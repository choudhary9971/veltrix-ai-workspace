import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';

describe('AuthService', () => {
  let service: AuthService;
  const usersService = {
    findByEmail: jest.fn(),
    createUser: jest.fn(),
    createUserWithWorkspace: jest.fn(),
    ensureDefaultWorkspaceForUser: jest.fn(),
  };
  const jwtService = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: usersService,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('does not return password hashes after signup', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.createUserWithWorkspace.mockResolvedValue({
      user: {
        id: 'user-1',
        email: 'test@example.com',
        name: 'Test User',
        avatar: null,
        password: 'hashed-password',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
      workspace: {
        id: 'workspace-1',
        name: 'Test Workspace',
      },
      membership: {
        role: 'OWNER',
      },
    });
    jwtService.signAsync.mockResolvedValue('signed-token');

    const result = await service.signup({
      name: 'Test User',
      email: 'test@example.com',
      password: 'password123',
    });

    expect(result.access_token).toBe('signed-token');
    expect(result.user).not.toHaveProperty('password');
  });
});
