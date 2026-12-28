import { Body, Controller, Delete, Get, HttpCode, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ChangePasswordDto } from '../auth/auth.dto';
import { AuthService } from '../auth/auth.service';
import { AuthUser, CurrentUser } from '../common/security';
import { AvatarDto, SettingsDto } from './users.dto';
import { UsersService } from './users.service';

@ApiTags('me')
@ApiBearerAuth()
@Controller('me')
export class MeController {
  constructor(
    private readonly users: UsersService,
    private readonly auth: AuthService,
  ) {}

  @Get()
  me(@CurrentUser() user: AuthUser) {
    return this.users.me(user.id);
  }

  @Put('avatar')
  setAvatar(@CurrentUser() user: AuthUser, @Body() dto: AvatarDto) {
    return this.users.setAvatar(user.id, dto.fileId);
  }

  @Delete('avatar')
  removeAvatar(@CurrentUser() user: AuthUser) {
    return this.users.setAvatar(user.id, null);
  }

  @Post('password')
  @HttpCode(200)
  async password(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
    await this.users.changePassword(user.id, dto);
    const { token, refreshToken } = await this.auth.renew(user.id);
    return { token, refreshToken };
  }

  @Get('settings')
  settings(@CurrentUser() user: AuthUser) {
    return this.users.getSettings(user.id);
  }

  @Put('settings')
  updateSettings(@CurrentUser() user: AuthUser, @Body() dto: SettingsDto) {
    return this.users.updateSettings(user.id, dto);
  }
}
