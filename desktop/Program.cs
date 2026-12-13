using System.Drawing;
using System.Reflection;
using System.Text;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace CobraTools.Desktop;

internal static class Program
{
    [STAThread]
    private static void Main()
    {
        ApplicationConfiguration.Initialize();
        Application.Run(new GameWindow());
    }
}

internal sealed class GameWindow : Form
{
    private const string Home = "https://www.habblet.city/";
    private readonly WebView2 browser = new() { Dock = DockStyle.Fill };
    private readonly ToolStripLabel status = new("Inicializando...");
    private readonly ToolStripButton back = new("Voltar") { Enabled = false };
    private readonly ToolStripButton home = new("Início") { Enabled = false };
    private readonly ToolStripButton reload = new("Recarregar") { Enabled = false };

    public GameWindow()
    {
        Text = "Cobra Tools Desktop — cliente não oficial";
        MinimumSize = new Size(800, 560);
        Size = new Size(1200, 800);
        StartPosition = FormStartPosition.CenterScreen;
        var toolbar = new ToolStrip { GripStyle = ToolStripGripStyle.Hidden, Dock = DockStyle.Top };
        toolbar.Items.AddRange(new ToolStripItem[] { back, home, reload, new ToolStripSeparator(), status });
        Controls.Add(browser);
        Controls.Add(toolbar);
        back.Click += (_, _) => { if (browser.CanGoBack) browser.GoBack(); };
        home.Click += (_, _) => browser.CoreWebView2?.Navigate(Home);
        reload.Click += (_, _) => browser.CoreWebView2?.Reload();
        Shown += async (_, _) => await InitializeAsync();
    }

    private static bool IsHotelUrl(string? url)
    {
        return Uri.TryCreate(url, UriKind.Absolute, out var u)
            && u.Scheme == Uri.UriSchemeHttps && u.IsDefaultPort
            && string.IsNullOrEmpty(u.UserInfo)
            && (u.Host.Equals("habblet.city", StringComparison.OrdinalIgnoreCase)
                || u.Host.EndsWith(".habblet.city", StringComparison.OrdinalIgnoreCase));
    }

    private static async Task<string> ReadResource(string name)
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name)
            ?? throw new InvalidOperationException("Recurso não incluído no aplicativo.");
        using var reader = new StreamReader(stream, Encoding.UTF8);
        return await reader.ReadToEndAsync();
    }

    private async Task InitializeAsync()
    {
        try
        {
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "CobraTools", "WebView2");
            var env = await CoreWebView2Environment.CreateAsync(userDataFolder: profile);
            await browser.EnsureCoreWebView2Async(env);
            var core = browser.CoreWebView2;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.Settings.IsGeneralAutofillEnabled = false;

            core.NavigationStarting += (_, e) =>
            {
                if (!IsHotelUrl(e.Uri))
                {
                    e.Cancel = true;
                    status.Text = "Navegação externa bloqueada.";
                }
                else status.Text = new Uri(e.Uri).Host;
            };
            core.NavigationCompleted += (_, e) =>
            {
                back.Enabled = browser.CanGoBack;
                if (!e.IsSuccess)
                    status.Text = "Falha de navegação: " + e.WebErrorStatus;
            };
            core.NewWindowRequested += (_, e) =>
            {
                e.Handled = true;
                if (IsHotelUrl(e.Uri))
                {
                    var url = e.Uri;
                    BeginInvoke(new Action(() => core.Navigate(url)));
                }
                else status.Text = "Janela externa bloqueada.";
            };
            core.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;

            // Script is embedded at build time, not downloaded as executable code.
            // Only allowed hotel game routes run it, before the document's own scripts.
            // No host bridge, password interception, cookie extraction or proxy.
            var guard = await ReadResource("CobraTools.Bootstrap.js");
            var script = await ReadResource("CobraTools.Userscript.js");
            await core.AddScriptToExecuteOnDocumentCreatedAsync(
                "(() => {\n" + guard + "\n" + script + "\n})();");
            home.Enabled = reload.Enabled = true;
            core.Navigate(Home);
        }
        catch (Exception ex)
        {
            status.Text = "Não foi possível iniciar.";
            MessageBox.Show(this,
                "Confira se o Microsoft Edge WebView2 Runtime está instalado e atualizado.\n\n" + ex.Message,
                "Cobra Tools Desktop", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
