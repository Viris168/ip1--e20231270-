import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { REVIEWABLE_STATUSES } from '../applications/application.rules';
import { ApplicationsService, reviewInclude } from '../applications/applications.service';
import type { ActingUser } from '../common/acting-user';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly applications: ApplicationsService
  ) {}

  async listForApplication(user: ActingUser, applicationId: number) {
    // Same visibility as the application itself (404 for another student's).
    const application = await this.applications.findOne(user, applicationId);
    return application.reviews;
  }

  async create(user: ActingUser, applicationId: number, dto: CreateReviewDto) {
    this.assertAdvisor(user, 'Only advisors can review applications');

    const exists = await this.prisma.application.count({ where: { id: applicationId } });
    if (!exists) {
      throw new NotFoundException('Application not found');
    }

    // Review insert and status change succeed or fail together (FR-REV-02/03).
    return this.prisma.$transaction(async (tx) => {
      // The status condition in the WHERE makes the check and the update one atomic step,
      // so two advisors deciding at the same moment cannot both succeed.
      const { count } = await tx.application.updateMany({
        where: { id: applicationId, status: { in: REVIEWABLE_STATUSES } },
        data: { status: dto.decision }
      });
      if (count === 0) {
        throw new ForbiddenException('Application is not awaiting review');
      }
      return tx.review.create({
        data: { ...dto, applicationId, advisorId: user.id },
        include: reviewInclude
      });
    });
  }

  async update(user: ActingUser, id: number, dto: UpdateReviewDto) {
    await this.assertAuthor(user, id, 'Only advisors can edit reviews', 'Only the author can edit this review');
    return this.prisma.review.update({ where: { id }, data: dto, include: reviewInclude });
  }

  async remove(user: ActingUser, id: number) {
    await this.assertAuthor(user, id, 'Only advisors can delete reviews', 'Only the author can delete this review');
    await this.prisma.review.delete({ where: { id } });
  }

  private async assertAuthor(user: ActingUser, id: number, roleMessage: string, authorMessage: string) {
    this.assertAdvisor(user, roleMessage);
    const review = await this.prisma.review.findUnique({ where: { id }, select: { advisorId: true } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    if (review.advisorId !== user.id) {
      throw new ForbiddenException(authorMessage);
    }
  }

  private assertAdvisor(user: ActingUser, message: string) {
    if (user.role !== Role.ADVISOR) {
      throw new ForbiddenException(message);
    }
  }
}
