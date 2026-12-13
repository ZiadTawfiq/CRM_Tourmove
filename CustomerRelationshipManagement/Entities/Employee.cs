using Microsoft.AspNetCore.Identity;
using System.Text.Json.Serialization;

namespace CustomerRelationshipManagement.Entities
{
    public class Employee : IdentityUser
    {
        public string Name { get; set; }
        public List<Lead> Leads { get; set; } = new List<Lead>();
        public List<Owner> Owners { get; set; } = new List<Owner>();
        public List<Project> Projects { get; set; } = new List<Project>();
        public int? GroupId { get; set; }
        public Group? Group { get; set; }
        public List<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
        public Role Role { get; set; }
        public List<string> TeamLeaderIds { get; set; } = new List<string>();
    }
}
