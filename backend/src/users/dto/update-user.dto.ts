import { IsOptional, IsString, Length } from 'class-validator';
import { Trim } from '../../common/transforms';

export class UpdateUserDto {
  @IsOptional()
  @Trim()
  @IsString()
  @Length(2, 100)
  fullName?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @Length(1, 20)
  studentIdNumber?: string;
}
