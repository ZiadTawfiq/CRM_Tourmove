using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class CommentsController(ICommentService commentService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<CommentDto>>> GetAll()
        {
            return Ok(await commentService.GetAllAsync());
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<CommentDto>> GetById(int id)
        {
            var comment = await commentService.GetByIdAsync(id);
            if (comment == null) return NotFound();
            return Ok(comment);
        }

        [HttpGet("lead/{leadId:int}")]
        public async Task<ActionResult<IEnumerable<CommentDto>>> GetByLeadId(int leadId)
        {
            return Ok(await commentService.GetCommentsByLeadIdAsync(leadId));
        }

        [HttpPost]
        public async Task<ActionResult<CommentDto>> Create([FromBody] CreateCommentDto createCommentDto)
        {
            var created = await commentService.CreateAsync(createCommentDto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            await commentService.DeleteAsync(id);
            return NoContent();
        }
    }
}
