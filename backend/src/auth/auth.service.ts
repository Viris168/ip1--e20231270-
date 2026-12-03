import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { publicUserSelect } from '../users/user.select';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const BCRYPT_ROUNDS = 10;
export const TOKEN_TTL_SECONDS = 24 * 60 * 60;

@Injectable()
export class AuthService {
  // Compared against when the email is unknown, so both failure paths take the same time.
  private readonly dummyHash = bcrypt.hashSync('timing-equaliser', BCRYPT_ROUNDS);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService
  ) {}

  async register(dto: RegisterDto) {
    const role = dto.role ?? Role.STUDENT;
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    try {
      return await this.prisma.user.create({
        data: {
          email: dto.email,
          passwordHash,
          fullName: dto.fullName,
          role,
          studentIdNumber: role === Role.STUDENT ? dto.studentIdNumber : null
        },
        select: publicUserSelect
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const target = String(error.meta?.target ?? '');
        throw new BadRequestException(
          target.includes('studentIdNumber') ? 'Student ID already registered' : 'Email already registered'
        );
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const valid = await bcrypt.compare(dto.password, user?.passwordHash ?? this.dummyHash);
    if (!user || !valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { passwordHash: _omit, updatedAt: _updated, ...publicUser } = user;
    const accessToken = await this.jwt.signAsync({ sub: user.id, role: user.role });
    return { accessToken, expiresIn: TOKEN_TTL_SECONDS, user: publicUser };
  }
}
