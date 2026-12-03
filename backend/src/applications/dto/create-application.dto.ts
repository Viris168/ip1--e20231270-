import { IsDateString, IsIn, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { IsAfter } from '../../common/is-after.validator';
import { Trim } from '../../common/transforms';
import { STUDENT_SETTABLE_STATUSES } from '../application.rules';

export class CreateApplicationDto {
  @Trim()
  @IsString()
  @Length(2, 120)
  companyName: string;

  @Trim()
  @IsString()
  @Length(2, 120)
  positionTitle: string;

  @Trim()
  @IsString()
  @Length(2, 120)
  location: string;

  @IsOptional()
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  @Max(100000)
  stipend?: number | null;

  @IsOptional()
  @IsIn(STUDENT_SETTABLE_STATUSES)
  status?: (typeof STUDENT_SETTABLE_STATUSES)[number];

  @IsDateString({ strict: true })
  startDate: string;

  @IsDateString({ strict: true })
  @IsAfter('startDate', { message: 'End date must be after start date' })
  endDate: string;
}
