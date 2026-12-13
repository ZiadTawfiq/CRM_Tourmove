using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace CustomerRelationshipManagement.Sevices
{
    public class AuthService(
        UserManager<Employee> userManager,
        RoleManager<IdentityRole> roleManager,
        TokenService tokenService,
        IHttpContextAccessor httpContextAccessor,
        IOptions<JwtSettings> jwtOptions) : IAuthService
    {
        public async Task<AuthResponseDto?> LoginAsync(LoginDto loginDto)
        {
            var user = await userManager.FindByEmailAsync(loginDto.Email);
            if (user == null)
                return null;

            if (await userManager.IsLockedOutAsync(user))
                throw new UnauthorizedAccessException("تم قفل الحساب مؤقتاً بسبب محاولات دخول خاطئة متكررة. حاول بعد 15 دقيقة.");

            if (!await userManager.CheckPasswordAsync(user, loginDto.Password))
            {
                await userManager.AccessFailedAsync(user);
                return null;
            }

            await userManager.ResetAccessFailedCountAsync(user);
            return await BuildAuthResponseAsync(user);
        }

        public async Task<AuthResponseDto> RegisterAsync(CreateEmployeeDto registerDto)
        {
            var existing = await userManager.FindByEmailAsync(registerDto.Email);
            if (existing != null)
                throw new InvalidOperationException("Email is already registered.");

            var user = new Employee
            {
                Name = registerDto.FullName,
                Email = registerDto.Email,
                UserName = registerDto.Email,
                Role = registerDto.Role
            };

            var createResult = await userManager.CreateAsync(user, registerDto.Password);
            if (!createResult.Succeeded)
            {
                var errors = string.Join("; ", createResult.Errors.Select(e => e.Description));
                throw new InvalidOperationException(errors);
            }

            var roleName = registerDto.Role.ToString();
            if (!await roleManager.RoleExistsAsync(roleName))
                await roleManager.CreateAsync(new IdentityRole(roleName));

            await userManager.AddToRoleAsync(user, roleName);

            return await BuildAuthResponseAsync(user);
        }

        public async Task<AuthResponseDto> ResetPasswordAsync(ResetPasswordDto dto)
        {
            if (dto.NewPassword != dto.ConfirmPassword)
                throw new InvalidOperationException("New password and confirmation do not match.");

            var currentUser = httpContextAccessor.HttpContext?.User;
            var user = currentUser != null ? await userManager.GetUserAsync(currentUser) : null;
            if (user == null)
                throw new UnauthorizedAccessException("User is not authenticated.");

            var result = await userManager.ChangePasswordAsync(user, dto.OldPassword, dto.NewPassword);
            if (!result.Succeeded)
            {
                var errors = string.Join("; ", result.Errors.Select(e => e.Description));
                throw new InvalidOperationException(errors);
            }

            return await BuildAuthResponseAsync(user);
        }

        public async Task<AuthResponseDto> RefreshTokenAsync(string refreshToken)
        {
            var tokens = await tokenService.RefreshAsync(refreshToken);
            var stored = await tokenService.GetRefreshTokenAsync(tokens.RefreshToken);
            var user = stored != null ? await userManager.FindByIdAsync(stored.UserId) : null;

            return new AuthResponseDto
            {
                Token = tokens.AccessToken,
                RefreshToken = tokens.RefreshToken,
                Expiration = DateTime.UtcNow.AddMinutes(jwtOptions.Value.AccessTokenExpirationMinutes),
                User = user != null ? await MapEmployeeAsync(user) : null!
            };
        }

        public async Task LogoutAsync(string refreshToken)
        {
            await tokenService.LogoutAsync(refreshToken);
        }

        private async Task<AuthResponseDto> BuildAuthResponseAsync(Employee user)
        {
            var accessToken = await tokenService.GenerateAccessTokenAsync(user);
            var refreshToken = await tokenService.GenerateRefreshTokenAsync(user);
            return new AuthResponseDto
            {
                Token = accessToken,
                RefreshToken = refreshToken,
                Expiration = DateTime.UtcNow.AddMinutes(jwtOptions.Value.AccessTokenExpirationMinutes),
                User = await MapEmployeeAsync(user)
            };
        }

        private async Task<EmployeeDto> MapEmployeeAsync(Employee user)
        {
            var roles = await userManager.GetRolesAsync(user);
            Enum.TryParse<Role>(roles.FirstOrDefault(), out var parsedRole);
            return new EmployeeDto
            {
                Id = user.Id,
                FullName = user.Name,
                Email = user.Email ?? string.Empty,
                Role = parsedRole,
                GroupId = user.GroupId
            };
        }
    }
}
