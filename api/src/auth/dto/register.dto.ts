import { IsEmail, IsNotEmpty, MaxLength, MinLength, Matches } from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email!: string;

  @IsNotEmpty()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9])/, {
    message: 'Password must contain uppercase, lowercase, number, and symbol',
  })
  password!: string;

  @IsNotEmpty()
  @MaxLength(100)
  name!: string;
}
