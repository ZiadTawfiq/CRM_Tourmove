using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Repositories;

namespace CustomerRelationshipManagement.Sevices
{
    public class ChannelService(IChannelRepository channelRepository) : IChannelService
    {
        public async Task<IEnumerable<ChannelDto>> GetAllAsync()
        {
            var channels = await channelRepository.GetAllAsync();
            return channels.Select(MapToDto);
        
        }

        public async Task<ChannelDto?> GetByIdAsync(int id)
        {
            var channel = await channelRepository.GetByIdAsync(id);
            if (channel is null)
            {
                return null;
            }
            return channel is null ? null : MapToDto(channel);
        
        }

        public async Task<ChannelDto> CreateAsync(CreateChannelDto createChannelDto)
        {
            var channel = new Channel
            {
                Name = createChannelDto.Name,
                IsCampaign = createChannelDto.IsCampaign
            };

            await channelRepository.CreateAsync(channel);

            return new ChannelDto
            {
                Id = channel.Id,
                Name = channel.Name,
                IsCampaign = channel.IsCampaign,
                LeadsCount = 0
            };
        }

        public async Task UpdateAsync(UpdateChannelDto updateChannelDto)
        {
            await channelRepository.UpdateAsync(updateChannelDto);
        }

        public async Task DeleteAsync(int id)
        {
            await channelRepository.DeleteAsync(id);
        }
        private static ChannelDto MapToDto(Channel channel)
        {
            return new ChannelDto
            {
                Id = channel.Id,
                LeadsCount = channel.Leads.Count(),
                Name = channel.Name,
                IsCampaign = channel.IsCampaign
            };
        }
    }
}
