using System.Reflection;

namespace Admin.SharedKernel.ValueObjects;

public static class DateValueObjects
{
    public static bool Is(Type type) => ValueObjectContract.Implements(type, typeof(IDateValueObject<>));

    public static IEnumerable<Type> InThisProject() => ValueObjectContract.InThisProject(typeof(IDateValueObject<>));

    public static IEnumerable<Type> InAssembly(Assembly assembly) =>
        ValueObjectContract.InAssembly(assembly, typeof(IDateValueObject<>));
}
