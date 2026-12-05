using System.Text;
using Madar.Infrastructure.Previews;
using Xunit;

namespace Madar.Tests;

public sealed class PreviewStoreTests : IDisposable
{
    private const string Commit = "0123456789abcdef0123456789abcdef01234567";

    private readonly string _root = Directory.CreateTempSubdirectory("madar-previews").FullName;
    private readonly Guid _project = Guid.NewGuid();

    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    [Fact]
    public async Task A_saved_file_reads_back_and_goes_with_its_version()
    {
        var store = new LocalPreviewStore(_root);
        await store.SaveAsync(_project, Commit, "screens.js", Text("console.log(1)"), Cancellation);

        await using (var saved = await store.OpenAsync(_project, Commit, "screens.js", Cancellation))
        {
            Assert.Equal("console.log(1)", await new StreamReader(saved!).ReadToEndAsync(Cancellation));
        }

        await store.DeleteAsync(_project, Commit, Cancellation);

        Assert.Null(await store.OpenAsync(_project, Commit, "screens.js", Cancellation));
    }

    [Fact]
    public async Task A_missing_file_is_null()
    {
        Assert.Null(await new LocalPreviewStore(_root).OpenAsync(_project, Commit, "picture.png", Cancellation));
    }

    [Theory]
    [InlineData(Commit, "../../escape.js")]
    [InlineData(Commit, "index.html")]
    [InlineData("../../../etc", "screens.js")]
    [InlineData("main", "screens.js")]
    public async Task Only_known_files_of_a_full_commit_are_stored(string commit, string name)
    {
        var store = new LocalPreviewStore(_root);

        await Assert.ThrowsAsync<ArgumentException>(() => store.SaveAsync(_project, commit, name, Text("x"), Cancellation));
        Assert.Empty(Directory.EnumerateFileSystemEntries(_root));
    }

    public void Dispose() => Directory.Delete(_root, recursive: true);

    private static MemoryStream Text(string text) => new(Encoding.UTF8.GetBytes(text));
}
