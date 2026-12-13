namespace CustomerRelationshipManagement.Sevices
{
    public interface IGroupAssignmentService
    {
        Task AssignTeamLeadersToGroupAsync(int groupId, List<string> teamLeaderIds);
        Task AssignSalesRepsToGroupAsync(int groupId, List<string> salesRepIds);
    }
}
