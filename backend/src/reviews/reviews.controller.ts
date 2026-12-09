import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { ActingUser, CurrentUser } from '../common/acting-user';
import { ParseIdPipe } from '../common/parse-id.pipe';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewsService } from './reviews.service';

// Reviews are created and listed under their application, but edited by their own ID.
@Controller()
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get('applications/:id/reviews')
  list(@CurrentUser() user: ActingUser, @Param('id', ParseIdPipe) applicationId: number) {
    return this.reviews.listForApplication(user, applicationId);
  }

  @Post('applications/:id/reviews')
  create(
    @CurrentUser() user: ActingUser,
    @Param('id', ParseIdPipe) applicationId: number,
    @Body() dto: CreateReviewDto
  ) {
    return this.reviews.create(user, applicationId, dto);
  }

  @Patch('reviews/:id')
  update(@CurrentUser() user: ActingUser, @Param('id', ParseIdPipe) id: number, @Body() dto: UpdateReviewDto) {
    return this.reviews.update(user, id, dto);
  }

  @Delete('reviews/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: ActingUser, @Param('id', ParseIdPipe) id: number) {
    return this.reviews.remove(user, id);
  }
}
