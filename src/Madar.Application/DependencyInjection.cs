using FluentValidation;
using Madar.Application.Building;
using Madar.Application.Common;
using Madar.Application.Projects;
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
        services.AddScoped<ILogoChooser, ModelLogoChooser>();
        services.AddSingleton(TimeProvider.System);
        return services;
    }
}
