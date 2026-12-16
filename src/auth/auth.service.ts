import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { SafeUser, UserRole } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './guards/jwt-auth.guard';

export interface AuthResponse {
  accessToken: string;
  expiresIn: string;
  user: SafeUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: dto.password,
      role: (dto.role as UserRole | undefined) ?? UserRole.STUDENT,
    });

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const existingUser = await this.usersService.findByEmail(dto.email);
    if (!existingUser) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      existingUser.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const safeUser = this.usersService.sanitize(existingUser);
    return this.buildAuthResponse(safeUser);
  }

  async getProfile(userId: string): Promise<SafeUser> {
    return this.usersService.findById(userId);
  }

  private async buildAuthResponse(user: SafeUser): Promise<AuthResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const secret = this.configService.get<string>('JWT_SECRET', 'dev-secret');
    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '1d');

    const accessToken = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: expiresIn as never,
    });

    return {
      accessToken,
      expiresIn,
      user,
    };
  }
}