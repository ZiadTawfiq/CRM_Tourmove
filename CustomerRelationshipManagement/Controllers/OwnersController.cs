using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class OwnersController(IOwnerService ownerService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<OwnerDto>>> GetAll()
        {
            return Ok(await ownerService.GetAllAsync());
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<OwnerDto>> GetById(int id)
        {
            var owner = await ownerService.GetByIdAsync(id);
            if (owner == null) return NotFound();
            return Ok(owner);
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<OwnerDto>> Create([FromBody] CreateOwnerDto createOwnerDto)
        {
            var created = await ownerService.CreateAsync(createOwnerDto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update([FromBody] UpdateOwnerDto updateOwnerDto)
        {
            await ownerService.UpdateAsync(updateOwnerDto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            await ownerService.DeleteAsync(id);
            return NoContent();
        }
    }
}
