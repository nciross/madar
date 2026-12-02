using Madar.Domain.Administration;
using Microsoft.EntityFrameworkCore;

namespace Madar.Application.Common;

public interface IAppDbContext
{
    DbSet<PlatformSettings> PlatformSettings { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}
