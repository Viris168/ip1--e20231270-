import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { ToLowerCase } from '../../common/transforms';

export class LoginDto {
  @ToLowerCase()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
