using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChannelsController(IChannelService channelService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ChannelDto>>> GetAll()
        {
            return Ok(await channelService.GetAllAsync());
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ChannelDto>> GetById(int id)
        {
            var channel = await channelService.GetByIdAsync(id);
            if (channel == null) return NotFound();
            return Ok(channel);
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<ChannelDto>> Create([FromBody] CreateChannelDto createChannelDto)
        {
            var created = await channelService.CreateAsync(createChannelDto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update([FromBody] UpdateChannelDto updateChannelDto)
        {
            await channelService.UpdateAsync(updateChannelDto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            await channelService.DeleteAsync(id);
            return NoContent();
        }
    }
}
