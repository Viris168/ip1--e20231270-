import { PickType } from '@nestjs/mapped-types';
import { CreateReviewDto } from './create-review.dto';

// Only the comment can change; `decision` is rejected as an unknown field because it already set the status.
export class UpdateReviewDto extends PickType(CreateReviewDto, ['comment'] as const) {}
