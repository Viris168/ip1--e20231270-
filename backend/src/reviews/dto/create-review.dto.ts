import { ReviewDecision } from '@prisma/client';
import { IsEnum, IsString, Length } from 'class-validator';
import { Trim } from '../../common/transforms';

export class CreateReviewDto {
  @Trim()
  @IsString()
  @Length(10, 2000)
  comment: string;

  @IsEnum(ReviewDecision)
  decision: ReviewDecision;
}
