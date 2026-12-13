using CustomerRelationshipManagement.Entities;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace CustomerRelationshipManagement.Data
{
    public static class DbSeeder
    {
        public static async Task SeedAsync(IServiceProvider serviceProvider)
        {
            using var scope = serviceProvider.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<Employee>>();
            var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();

            await context.Database.EnsureCreatedAsync();

            await context.Database.ExecuteSqlRawAsync(@"
                IF COL_LENGTH('LeadDuplicates', 'AttemptedName') IS NULL
                BEGIN
                    ALTER TABLE LeadDuplicates ADD
                        AttemptedName NVARCHAR(MAX) NULL,
                        AttemptedPhoneNumber NVARCHAR(MAX) NULL,
                        AttemptedProjectId INT NULL,
                        AttemptedChannelId INT NULL,
                        AttemptedBudget DECIMAL(18,2) NULL,
                        AttemptedTypeLead INT NULL,
                        AttemptedAssignedEmployeeId NVARCHAR(450) NULL;
                END
            ");

            // 1. Seed Roles
            foreach (var roleName in Enum.GetNames<Role>())
            {
                if (!await roleManager.RoleExistsAsync(roleName))
                {
                    await roleManager.CreateAsync(new IdentityRole(roleName));
                }
            }

            // 2. Seed Admin User Only
            const string adminEmail = "admin@tourmove.com";
            if (await userManager.FindByEmailAsync(adminEmail) == null)
            {
                var admin = new Employee
                {
                    Name = "Admin",
                    Email = adminEmail,
                    UserName = adminEmail,
                    EmailConfirmed = true
                };

                var result = await userManager.CreateAsync(admin, "Admin@123");
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(admin, Role.Admin.ToString());
                }
            }
        }
    }
}
