using CustomerRelationshipManagement.Entities;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;

namespace CustomerRelationshipManagement.Data
{
    public class AppDbContext : IdentityDbContext<Employee>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Lead>()
                .HasIndex(l => l.PhoneNumber);


            modelBuilder.Entity<Lead>()
               .HasIndex(l => l.EmployeeId);
            modelBuilder.Entity<Lead>()
                .HasIndex(l => l.Status);
            modelBuilder.Entity<Lead>()
                .HasIndex(l => l.ChannelId);
            modelBuilder.Entity<Lead>()
                .HasIndex(l => l.Created);



            modelBuilder.Entity<LeadGroup>()
                .HasKey(lg => new { lg.LeadId, lg.GroupId });
            modelBuilder.Entity<LeadGroup>()
                .HasOne(lg => lg.Lead)
                .WithMany(l => l.LeadGroups)
                .HasForeignKey(lg => lg.LeadId);
            modelBuilder.Entity<LeadGroup>()
                .HasOne(lg => lg.Group)
                .WithMany(g => g.LeadGroups)
                .HasForeignKey(lg => lg.GroupId);


            modelBuilder.Entity<Group>()
                .HasMany(g => g.Projects)
                .WithOne(p => p.Group)
                .HasForeignKey(p => p.GroupId);

            modelBuilder.Entity<ProjectLead>()
                .HasKey(pl => new { pl.ProjectId, pl.LeadId });
            modelBuilder.Entity<ProjectLead>()
                .HasOne(pl => pl.Project)
                .WithMany(p => p.ProjectLeads)
                .HasForeignKey(pl => pl.ProjectId);
            modelBuilder.Entity<ProjectLead>()
                .HasOne(pl => pl.Lead)
                .WithMany(l => l.ProjectLeads)
                .HasForeignKey(pl => pl.LeadId);

            modelBuilder.Entity<LeadDuplicate>()
                .HasOne(ld => ld.Lead)
                .WithMany(l => l.LeadDuplicates)
                .HasForeignKey(ld => ld.LeadId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<LeadDuplicate>()
                .HasOne(ld => ld.DuplicateLead)
                .WithMany()
                .HasForeignKey(ld => ld.DuplicateLeadId)
                .OnDelete(DeleteBehavior.NoAction);

            modelBuilder.Entity<RefreshToken>(entity =>
            {
                entity.HasKey(rt => rt.Id);

                entity.Property(rt => rt.TokenHash)
                    .HasMaxLength(44)
                    .IsRequired();

                entity.HasIndex(rt => rt.TokenHash)
                    .IsUnique();

                entity.Property(rt => rt.FamilyId)
                    .HasMaxLength(36)
                    .IsRequired();

                entity.HasIndex(rt => rt.FamilyId);

                entity.Property(rt => rt.ReplaceedByTokenHash)
                    .HasMaxLength(44);

                entity.HasOne(rt => rt.User)
                    .WithMany()
                    .HasForeignKey(rt => rt.UserId)
                    .OnDelete(DeleteBehavior.Cascade);
            });

            
            modelBuilder.ApplyConfigurationsFromAssembly(
                typeof(AppDbContext).Assembly);
        }
        public DbSet<Employee> Employees { get; set; }
        public DbSet<Channel> Channels { get; set; }
        public DbSet<Comment> Comments {  get; set; }
        public DbSet<Project> Projects { get; set; }
        public DbSet<Owner> Owners { get; set; }
        public DbSet<Lead> Leads { get; set; }
        public DbSet<LeadHistory> LeadHistories { get; set; }
        public DbSet<Group> Groups { get; set; }
        public DbSet<LeadGroup> LeadGroups { get; set; }
        public DbSet<LeadDuplicate> LeadDuplicates { get; set; }
        public DbSet<ProjectLead> ProjectLeads { get; set; }
        public DbSet<RefreshToken> RefreshTokens { get; set; }

    }
}
