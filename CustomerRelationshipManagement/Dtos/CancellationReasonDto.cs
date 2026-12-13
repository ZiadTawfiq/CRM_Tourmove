namespace CustomerRelationshipManagement.Dtos
{
    public class CancellationReasonDto
    {
        public int Id { get; set; }
        public string Reason { get; set; } = string.Empty;
    }

    public class CreateCancellationReasonDto
    {
        public string Reason { get; set; } = string.Empty;
    }

    public class UpdateCancellationReasonDto
    {
        public int Id { get; set; }
        public string Reason { get; set; } = string.Empty;
    }
}
