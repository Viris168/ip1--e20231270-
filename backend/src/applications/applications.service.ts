import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import type { ActingUser } from '../common/acting-user';
import { isEmptyPatch, validationFailed } from '../common/validation';
import { PrismaService } from '../prisma/prisma.service';
import { DELETABLE_STATUSES, LOCKED_STATUSES } from './application.rules';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ListApplicationsQuery } from './dto/list-applications.query';
import { UpdateApplicationDto } from './dto/update-application.dto';

const listInclude = {
  student: { select: { id: true, fullName: true, studentIdNumber: true } },
  _count: { select: { reviews: true } }
} satisfies Prisma.ApplicationInclude;

export const reviewInclude = {
  advisor: { select: { id: true, fullName: true } }
} satisfies Prisma.ReviewInclude;

type ApplicationWithCount = Prisma.ApplicationGetPayload<{ include: typeof listInclude }>;

// Turns Prisma's `_count` into the contract's flat `reviewCount`.
function toResponse<T extends ApplicationWithCount>({ _count, ...application }: T) {
  return { ...application, reviewCount: _count.reviews };
}

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: ActingUser, query: ListApplicationsQuery) {
    const where: Prisma.ApplicationWhereInput = {
      // Students only ever see their own rows (FR-APP-03); advisors see all (FR-APP-04).
      ...(user.role === Role.STUDENT ? { studentId: user.id } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { companyName: { contains: query.search, mode: 'insensitive' } },
              { positionTitle: { contains: query.search, mode: 'insensitive' } }
            ]
          }
        : {})
    };

    const [rows, totalItems] = await this.prisma.$transaction([
      this.prisma.application.findMany({
        where,
        include: listInclude,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit
      }),
      this.prisma.application.count({ where })
    ]);

    return {
      data: rows.map(toResponse),
      totalItems,
      totalPages: Math.ceil(totalItems / query.limit),
      currentPage: query.page,
      pageSize: query.limit
    };
  }

  async findOne(user: ActingUser, id: number) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { ...listInclude, reviews: { include: reviewInclude, orderBy: { createdAt: 'asc' } } }
    });
    // Another student's application looks exactly like a missing one (IDOR, NFR-SEC-04).
    if (!application || (user.role === Role.STUDENT && application.studentId !== user.id)) {
      throw new NotFoundException('Application not found');
    }
    return toResponse(application);
  }

  async create(user: ActingUser, dto: CreateApplicationDto) {
    this.assertStudent(user, 'Only students can create applications');
    const application = await this.prisma.application.create({
      data: {
        ...dto,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        studentId: user.id
      },
      include: listInclude
    });
    return toResponse(application);
  }

  async update(user: ActingUser, id: number, dto: UpdateApplicationDto) {
    this.assertStudent(user, 'Only students can edit applications');
    const current = await this.findOwned(user, id);
    if (LOCKED_STATUSES.includes(current.status)) {
      throw new ForbiddenException('Approved or rejected applications cannot be modified');
    }
    if (isEmptyPatch(dto)) {
      throw new BadRequestException('At least one field is required');
    }

    const startDate = dto.startDate ? new Date(dto.startDate) : current.startDate;
    const endDate = dto.endDate ? new Date(dto.endDate) : current.endDate;
    if (endDate <= startDate) {
      throw validationFailed([{ field: 'endDate', message: 'End date must be after start date' }]);
    }

    const application = await this.prisma.application.update({
      where: { id },
      data: {
        ...dto,
        startDate,
        endDate,
        // Editing after "needs changes" resubmits the application (Story 5).
        ...(current.status === 'NEEDS_CHANGES' ? { status: 'APPLIED' } : {})
      },
      include: listInclude
    });
    return toResponse(application);
  }

  async remove(user: ActingUser, id: number) {
    this.assertStudent(user, 'Only students can delete applications');
    const current = await this.findOwned(user, id);
    if (!DELETABLE_STATUSES.includes(current.status)) {
      throw new ForbiddenException('Only draft or applied applications can be deleted');
    }
    if (current._count.reviews > 0) {
      throw new ForbiddenException('Cannot delete application with existing reviews');
    }
    // If a review lands between the check and the delete, the FK RESTRICT makes this fail with 403.
    await this.prisma.application.delete({ where: { id } });
  }

  private assertStudent(user: ActingUser, message: string) {
    if (user.role !== Role.STUDENT) {
      throw new ForbiddenException(message);
    }
  }

  private async findOwned(user: ActingUser, id: number) {
    const application = await this.prisma.application.findUnique({
      where: { id },
      include: { _count: { select: { reviews: true } } }
    });
    if (!application || application.studentId !== user.id) {
      throw new NotFoundException('Application not found');
    }
    return application;
  }
}
