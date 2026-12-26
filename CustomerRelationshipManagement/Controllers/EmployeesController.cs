using CustomerRelationshipManagement.Dtos;
using CustomerRelationshipManagement.Entities;
using CustomerRelationshipManagement.Pagination;
using CustomerRelationshipManagement.Sevices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CustomerRelationshipManagement.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EmployeesController(IEmployeeService employeeService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IEnumerable<EmployeeDto>>> GetAll()
        {
            return Ok(await employeeService.GetAllAsync());
        }

        [HttpGet("paged")]
        public async Task<ActionResult<PagedResult<EmployeeDto>>> GetPaged(
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10)
        {
            return Ok(await employeeService.GetPagedAsync(pageNumber, pageSize));
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<EmployeeDto>> GetById(string id)
        {
            var employee = await employeeService.GetByIdAsync(id);
            if (employee == null) return NotFound();
            return Ok(employee);
        }

        [HttpGet("role/{role}")]
        public async Task<ActionResult<IEnumerable<EmployeeDto>>> GetByRole(Role role)
        {
            return Ok(await employeeService.GetByRoleAsync(role));
        }

        [HttpGet("me")]
        public async Task<ActionResult<EmployeeDto>> GetCurrentUser()
        {
            return Ok(await employeeService.GetCurrentUserAsync());
        }

        [HttpPost]
        [Authorize(Roles = "Admin")]
        public async Task<ActionResult<EmployeeDto>> Create([FromBody] CreateEmployeeDto createEmployeeDto)
        {
            var created = await employeeService.CreateAsync(createEmployeeDto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Update([FromBody] UpdateEmployeeDto updateEmployeeDto)
        {
            await employeeService.UpdateAsync(updateEmployeeDto);
            return NoContent();
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(string id)
        {
            await employeeService.DeleteAsync(id);
            return NoContent();
        }
    }
}
