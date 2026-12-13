using System.Drawing;
using System.Diagnostics;
using System.Globalization;
using System.Net.Http;
using System.Net.Http.Headers;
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
    private readonly ToolStripButton updates = new("Atualizações");
    private const string ReleasePage = "https://github.com/2k9j7y6j2p-source/copiador-de-quarto/releases/tag/desktop-preview";
    private const string BuildUrl = "https://github.com/2k9j7y6j2p-source/copiador-de-quarto/releases/download/desktop-preview/desktop-build.txt";
    private static readonly HttpClient updateClient = new()
    {
        Timeout = TimeSpan.FromSeconds(15),
        MaxResponseContentBufferSize = 1024
    };

    public GameWindow()
    {
        Text = "Cobra Tools Desktop — cliente não oficial";
        MinimumSize = new Size(800, 560);
        Size = new Size(1200, 800);
        StartPosition = FormStartPosition.CenterScreen;
        var toolbar = new ToolStrip { GripStyle = ToolStripGripStyle.Hidden, Dock = DockStyle.Top };
        toolbar.Items.AddRange(new ToolStripItem[] { back, home, reload, updates, new ToolStripSeparator(), status });
        Controls.Add(browser);
        Controls.Add(toolbar);
        back.Click += (_, _) => { if (browser.CanGoBack) browser.GoBack(); };
        home.Click += (_, _) => browser.CoreWebView2?.Navigate(Home);
        reload.Click += (_, _) => browser.CoreWebView2?.Reload();
        updates.Click += async (_, _) => await CheckUpdatesAsync(true);
        Shown += async (_, _) =>
        {
            _ = CheckUpdatesAsync(false);
            await InitializeAsync();
        };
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

    private async Task CheckUpdatesAsync(bool interactive)
    {
        if (!updates.Enabled) return;
        updates.Enabled = false;
        updates.Text = "Verificando...";
        try
        {
            var localText = (await ReadResource("CobraTools.BuildNumber")).Trim();
            if (!long.TryParse(localText, NumberStyles.None, CultureInfo.InvariantCulture, out var local))
                throw new InvalidDataException("Identificador local inválido.");
            using var request = new HttpRequestMessage(HttpMethod.Get, BuildUrl);
            request.Headers.CacheControl = new CacheControlHeaderValue { NoCache = true };
            using var response = await updateClient.SendAsync(request);
            response.EnsureSuccessStatusCode();
            var remoteText = (await response.Content.ReadAsStringAsync()).Trim();
            if (!long.TryParse(remoteText, NumberStyles.None, CultureInfo.InvariantCulture, out var remote) || remote <= 0)
                throw new InvalidDataException("Identificador publicado inválido.");
            if (IsDisposed || Disposing) return;
            bool available = local == 0 || remote > local;
            updates.Text = available ? "Atualização disponível" : "Atualizações";
            updates.ToolTipText = $"Compilação instalada: {local}; publicada: {remote}";
            if (!interactive) return;
            if (!available)
            {
                MessageBox.Show(this, "Você já possui a compilação publicada ou uma mais recente.",
                    "CobraTools AutoUpdate", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }
            if (MessageBox.Show(this,
                $"Compilação publicada: {remote}. Abrir a página oficial para baixar o ZIP do Windows?\n\n" +
                "Confira o SHA-256 e a origem do arquivo antes de instalar. Prévia sem assinatura de distribuição. Nenhum código será executado automaticamente.",
                "CobraTools AutoUpdate", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                Process.Start(new ProcessStartInfo(ReleasePage) { UseShellExecute = true });
        }
        catch (Exception)
        {
            if (IsDisposed || Disposing) return;
            updates.Text = "Atualizações";
            if (interactive)
                MessageBox.Show(this, "Não foi possível verificar agora. Tente novamente mais tarde.",
                    "CobraTools AutoUpdate", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
        finally
        {
            if (!IsDisposed && !Disposing) updates.Enabled = true;
        }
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
