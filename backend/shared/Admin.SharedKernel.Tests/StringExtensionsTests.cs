using Admin.SharedKernel;

namespace Admin.SharedKernel.Tests;

public class StringExtensionsTests
{
    [Theory]
    [InlineData("1", 1)]
    [InlineData("123", 123)]
    [InlineData("00123", 123)]
    [InlineData("2147483647", int.MaxValue)]
    public void ToPositiveIntOrNull_ComInteiroPositivo_RetornaNumero(string value, int expected)
    {
        value.ToPositiveIntOrNull().Should().Be(expected);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData(" ")]
    [InlineData(" 123 ")]
    [InlineData("texto")]
    [InlineData("#123")]
    [InlineData("12a")]
    [InlineData("+123")]
    [InlineData("-123")]
    [InlineData("0")]
    [InlineData("000")]
    [InlineData("1.23")]
    [InlineData("1,23")]
    [InlineData("1 23")]
    [InlineData("１２３")]
    [InlineData("١٢٣")]
    [InlineData("2147483648")]
    public void ToPositiveIntOrNull_SemInteiroPositivoValido_RetornaNull(string? value)
    {
        value.ToPositiveIntOrNull().Should().BeNull();
    }
}
