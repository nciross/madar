using FluentValidation;
using Madar.Application.Building;
using Madar.Application.Common;
using Mediator;
using Microsoft.Extensions.DependencyInjection;

namespace Madar.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddMediator(options => options.ServiceLifetime = ServiceLifetime.Scoped);
        services.AddScoped(typeof(IPipelineBehavior<,>), typeof(ValidationBehavior<,>));
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);
        services.AddScoped<BuilderAgent>();
        services.AddScoped<BuildExecutor>();
        services.AddScoped<ProjectLookup>();
        services.AddSingleton(TimeProvider.System);
        return services;
    }
}
