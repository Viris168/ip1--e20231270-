import { Role } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, Length, Matches, ValidateIf } from 'class-validator';
import { ToLowerCase, Trim } from '../../common/transforms';

export class RegisterDto {
  @ToLowerCase()
  @IsEmail()
  email: string;

  // 72 is bcrypt's input limit; longer passwords would be silently truncated.
  @IsString()
  @Length(8, 72)
  @Matches(/[A-Za-z]/, { message: 'password must contain at least one letter' })
  @Matches(/\d/, { message: 'password must contain at least one digit' })
  password: string;

  @Trim()
  @IsString()
  @Length(2, 100)
  fullName: string;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;

  @ValidateIf((dto: RegisterDto) => (dto.role ?? Role.STUDENT) === Role.STUDENT)
  @Trim()
  @IsString()
  @Length(1, 20)
  studentIdNumber?: string;
}
