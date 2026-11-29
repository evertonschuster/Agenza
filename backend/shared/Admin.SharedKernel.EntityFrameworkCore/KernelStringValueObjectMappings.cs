namespace Admin.SharedKernel.EntityFrameworkCore;

internal sealed class FullNameMapping : IStringValueObjectMapping<FullName>
{
    public int MaxLength => FullName.MaxLength;
}

internal sealed class PhoneNumberMapping : IStringValueObjectMapping<PhoneNumber>
{
    public int MaxLength => PhoneNumber.MaxLength;
}

internal sealed class EmailAddressMapping : IStringValueObjectMapping<EmailAddress>
{
    public int MaxLength => EmailAddress.MaxLength;
}

internal sealed class CpfNumberMapping : IStringValueObjectMapping<CpfNumber>
{
    public int MaxLength => CpfNumber.Length;
}

internal sealed class AdministrativeNotesMapping : IStringValueObjectMapping<AdministrativeNotes>
{
    public int MaxLength => AdministrativeNotes.MaxLength;
}
