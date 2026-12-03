import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common';
import { ActingUser, CurrentUser } from '../common/acting-user';
import { ParseIdPipe } from '../common/parse-id.pipe';
import { ApplicationsService } from './applications.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { ListApplicationsQuery } from './dto/list-applications.query';
import { UpdateApplicationDto } from './dto/update-application.dto';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Get()
  list(@CurrentUser() user: ActingUser, @Query() query: ListApplicationsQuery) {
    return this.applications.list(user, query);
  }

  @Post()
  create(@CurrentUser() user: ActingUser, @Body() dto: CreateApplicationDto) {
    return this.applications.create(user, dto);
  }

  @Get(':id')
  findOne(@CurrentUser() user: ActingUser, @Param('id', ParseIdPipe) id: number) {
    return this.applications.findOne(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: ActingUser,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: UpdateApplicationDto
  ) {
    return this.applications.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: ActingUser, @Param('id', ParseIdPipe) id: number) {
    return this.applications.remove(user, id);
  }
}
