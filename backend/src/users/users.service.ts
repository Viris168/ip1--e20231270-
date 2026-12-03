import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { ActingUser } from '../common/acting-user';
import { isEmptyPatch } from '../common/validation';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { publicUserSelect } from './user.select';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findMe(user: ActingUser) {
    const me = await this.prisma.user.findUnique({ where: { id: user.id }, select: publicUserSelect });
    if (!me) {
      throw new NotFoundException('User not found');
    }
    return me;
  }

  async updateMe(user: ActingUser, dto: UpdateUserDto) {
    if (isEmptyPatch(dto)) {
      throw new BadRequestException('At least one field is required');
    }
    if (dto.studentIdNumber !== undefined && user.role !== 'STUDENT') {
      throw new BadRequestException('Only students have a student ID number');
    }
    try {
      return await this.prisma.user.update({ where: { id: user.id }, data: dto, select: publicUserSelect });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new BadRequestException('Student ID already registered');
      }
      throw error;
    }
  }
}
