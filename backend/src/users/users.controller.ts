import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import { ActingUser, CurrentUser } from '../common/acting-user';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  findMe(@CurrentUser() user: ActingUser) {
    return this.users.findMe(user);
  }

  @Patch('me')
  updateMe(@CurrentUser() user: ActingUser, @Body() dto: UpdateUserDto) {
    return this.users.updateMe(user, dto);
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  removeMe(@CurrentUser() user: ActingUser) {
    return this.users.removeMe(user);
  }
}
