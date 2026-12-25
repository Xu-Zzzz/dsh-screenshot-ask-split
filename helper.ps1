param(
  [Parameter(Mandatory = $true)][string]$RequestBase64
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$nativeAndOverlay = @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace DshShot
{
    public static class Win32
    {
        [StructLayout(LayoutKind.Sequential)]
        public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
        [StructLayout(LayoutKind.Sequential)]
        public struct POINT { public int X; public int Y; }

        public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
        [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr hWnd);
        [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
        [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr hWnd, out RECT rect);
        [DllImport("user32.dll")] public static extern bool ClientToScreen(IntPtr hWnd, ref POINT point);
        [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr hWnd);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int maxCount);
        [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);
        [DllImport("user32.dll")] public static extern IntPtr SetProcessDpiAwarenessContext(IntPtr value);
        [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
        [DllImport("shcore.dll")] public static extern int SetProcessDpiAwareness(int value);
        [DllImport("dwmapi.dll")] public static extern int DwmFlush();

        public static void EnableDpiAwareness()
        {
            try { if (SetProcessDpiAwarenessContext(new IntPtr(-4)) != IntPtr.Zero) return; } catch { }
            try { if (SetProcessDpiAwareness(2) == 0) return; } catch { }
            try { SetProcessDPIAware(); } catch { }
        }

        private static bool TitleMatches(string windowTitle, string wanted)
        {
            if (string.IsNullOrEmpty(wanted)) return false;
            if (windowTitle == wanted) return true;
            if (windowTitle.EndsWith(" - " + wanted)) return true;
            if (windowTitle.EndsWith(" \u2014 " + wanted)) return true;
            return false;
        }

        public static IntPtr FindWindowByTitle(string wanted)
        {
            IntPtr found = IntPtr.Zero;
            IntPtr foreground = GetForegroundWindow();
            IntPtr brandFallback = IntPtr.Zero;
            int largestArea = 0;
            EnumWindows(delegate(IntPtr h, IntPtr l)
            {
                if (!IsWindowVisible(h)) return true;
                int length = GetWindowTextLength(h);
                if (length <= 0) return true;
                StringBuilder sb = new StringBuilder(length + 2);
                GetWindowText(h, sb, sb.Capacity);
                string title = sb.ToString();
                if (TitleMatches(title, wanted))
                {
                    found = h;
                    return false;
                }
                if (title.IndexOf("DeepSeek Harness", StringComparison.OrdinalIgnoreCase) >= 0)
                {
                    RECT r;
                    if (GetWindowRect(h, out r))
                    {
                        int area = (r.Right - r.Left) * (r.Bottom - r.Top);
                        if (area > largestArea) { largestArea = area; brandFallback = h; }
                    }
                }
                return true;
            }, IntPtr.Zero);
            if (found != IntPtr.Zero) return found;
            if (brandFallback != IntPtr.Zero) return brandFallback;
            // A caller-invoked desktop selection can still use the current foreground window.
            if (foreground != IntPtr.Zero && IsWindowVisible(foreground)) return foreground;
            return IntPtr.Zero;
        }
    }

    public class SelectionSurface : FrameworkElement
    {
        public BitmapSource Source;
        private Rect? selection;
        private static readonly Brush DimBrush = new SolidColorBrush(Color.FromArgb(128, 0, 0, 0));
        private static readonly Brush SoftDimBrush = new SolidColorBrush(Color.FromArgb(48, 0, 0, 0));
        private static readonly Brush AccentBrush = new SolidColorBrush(Color.FromRgb(45, 140, 255));
        private static readonly Pen BorderPen = new Pen(AccentBrush, 2.0);
        private static readonly Pen HandlePen = new Pen(new SolidColorBrush(Color.FromRgb(37, 99, 235)), 1.5);
        private static readonly Brush HandleBrush = Brushes.White;

        public SelectionSurface()
        {
            Focusable = true;
            ClipToBounds = true;
            Cursor = Cursors.Cross;
            SnapsToDevicePixels = true;
        }

        public Rect? Selection
        {
            get { return selection; }
            set { selection = value; InvalidateVisual(); }
        }

        public double ScaleX { get { return ActualWidth <= 0 || Source == null ? 1.0 : ActualWidth / Source.PixelWidth; } }
        public double ScaleY { get { return ActualHeight <= 0 || Source == null ? 1.0 : ActualHeight / Source.PixelHeight; } }

        public Point ToPhysical(Point dip)
        {
            double x = Math.Max(0, Math.Min(Source.PixelWidth, dip.X / ScaleX));
            double y = Math.Max(0, Math.Min(Source.PixelHeight, dip.Y / ScaleY));
            return new Point(x, y);
        }

        public Rect ToDip(Rect physical)
        {
            return new Rect(physical.X * ScaleX, physical.Y * ScaleY, physical.Width * ScaleX, physical.Height * ScaleY);
        }

        public Point[] HandlePoints(Rect dipRect)
        {
            double mx = dipRect.Left + dipRect.Width / 2.0;
            double my = dipRect.Top + dipRect.Height / 2.0;
            return new Point[]
            {
                new Point(dipRect.Left, dipRect.Top),
                new Point(mx, dipRect.Top),
                new Point(dipRect.Right, dipRect.Top),
                new Point(dipRect.Right, my),
                new Point(dipRect.Right, dipRect.Bottom),
                new Point(mx, dipRect.Bottom),
                new Point(dipRect.Left, dipRect.Bottom),
                new Point(dipRect.Left, my)
            };
        }

        public int HitHandle(Point dip)
        {
            if (!selection.HasValue) return -1;
            Point[] points = HandlePoints(ToDip(selection.Value));
            for (int i = 0; i < points.Length; i++)
            {
                if (Math.Abs(dip.X - points[i].X) <= 11.0 && Math.Abs(dip.Y - points[i].Y) <= 11.0) return i;
            }
            return -1;
        }

        protected override void OnRender(DrawingContext dc)
        {
            base.OnRender(dc);
            if (Source == null || ActualWidth <= 0 || ActualHeight <= 0) return;
            Rect full = new Rect(0, 0, ActualWidth, ActualHeight);
            dc.DrawImage(Source, full);
            if (!selection.HasValue)
            {
                dc.DrawRectangle(SoftDimBrush, null, full);
                return;
            }
            Rect r = ToDip(selection.Value);
            dc.DrawRectangle(DimBrush, null, new Rect(0, 0, full.Width, Math.Max(0, r.Top)));
            dc.DrawRectangle(DimBrush, null, new Rect(0, r.Bottom, full.Width, Math.Max(0, full.Height - r.Bottom)));
            dc.DrawRectangle(DimBrush, null, new Rect(0, r.Top, Math.Max(0, r.Left), r.Height));
            dc.DrawRectangle(DimBrush, null, new Rect(r.Right, r.Top, Math.Max(0, full.Width - r.Right), r.Height));
            dc.DrawRectangle(null, BorderPen, r);
            Point[] handles = HandlePoints(r);
            for (int i = 0; i < handles.Length; i++)
            {
                dc.DrawRoundedRectangle(HandleBrush, HandlePen,
                    new Rect(handles[i].X - 6.0, handles[i].Y - 6.0, 12.0, 12.0), 2.0, 2.0);
            }
        }
    }

    public class SelectionWindow : Window
    {
        private readonly BitmapSource source;
        private readonly int pixelWidth;
        private readonly int pixelHeight;
        private readonly int idleMs;
        private readonly int parentPid;
        private readonly SelectionSurface surface;
        private readonly Canvas chrome;
        private readonly Border toolbar;
        private readonly Border hint;
        private readonly TextBlock dimensionText;
        private readonly DispatcherTimer timer;
        private readonly Stopwatch clock = Stopwatch.StartNew();
        private long lastActivity;
        private Rect? selection;
        private Rect startSelection;
        private Point startPhysical;
        private string gesture;
        private int gestureHandle = -1;
        private bool finished;
        private const int MinSize = 4;

        public bool Confirmed { get; private set; }
        public string Reason { get; private set; }
        public Int32Rect SelectedRect { get; private set; }

        public SelectionWindow(BitmapSource image, int idleMilliseconds, int ownerPid,
            string hintLabel, string confirmLabel, string cancelLabel, string unitLabel)
        {
            source = image;
            pixelWidth = image.PixelWidth;
            pixelHeight = image.PixelHeight;
            idleMs = idleMilliseconds;
            parentPid = ownerPid;
            Reason = "cancelled";
            ToolbarText = confirmLabel;
            CancelText = cancelLabel;

            Title = "DSH screenshot selection";
            WindowStyle = WindowStyle.None;
            ResizeMode = ResizeMode.NoResize;
            ShowInTaskbar = false;
            Topmost = true;
            WindowStartupLocation = WindowStartupLocation.Manual;
            Left = 0;
            Top = 0;
            Width = SystemParameters.PrimaryScreenWidth;
            Height = SystemParameters.PrimaryScreenHeight;
            Background = Brushes.Black;
            UseLayoutRounding = true;

            Grid root = new Grid();
            surface = new SelectionSurface();
            surface.Source = image;
            surface.MouseLeftButtonDown += OnMouseDown;
            surface.MouseRightButtonDown += OnRightDown;
            surface.MouseMove += OnMouseMove;
            surface.MouseLeftButtonUp += OnMouseUp;
            root.Children.Add(surface);

            chrome = new Canvas();
            root.Children.Add(chrome);
            Content = root;

            hint = new Border();
            hint.Background = new SolidColorBrush(Color.FromArgb(225, 25, 28, 35));
            hint.BorderBrush = new SolidColorBrush(Color.FromArgb(70, 255, 255, 255));
            hint.BorderThickness = new Thickness(1);
            hint.CornerRadius = new CornerRadius(9);
            hint.Padding = new Thickness(16, 9, 16, 9);
            hint.Child = new TextBlock
            {
                Text = hintLabel ?? "",
                Foreground = Brushes.White,
                FontSize = 13,
                FontFamily = new FontFamily("Microsoft YaHei UI, Segoe UI"),
                TextWrapping = TextWrapping.Wrap,
                TextAlignment = TextAlignment.Center
            };
            chrome.Children.Add(hint);

            toolbar = new Border();
            toolbar.Background = new SolidColorBrush(Color.FromArgb(238, 25, 28, 35));
            toolbar.BorderBrush = new SolidColorBrush(Color.FromArgb(70, 255, 255, 255));
            toolbar.BorderThickness = new Thickness(1);
            toolbar.CornerRadius = new CornerRadius(10);
            toolbar.Padding = new Thickness(12, 7, 8, 7);
            toolbar.Visibility = Visibility.Collapsed;

            StackPanel row = new StackPanel();
            row.Orientation = Orientation.Horizontal;
            dimensionText = new TextBlock();
            dimensionText.Foreground = Brushes.White;
            dimensionText.FontSize = 14;
            dimensionText.FontWeight = FontWeights.SemiBold;
            dimensionText.VerticalAlignment = VerticalAlignment.Center;
            row.Children.Add(dimensionText);

            TextBlock unit = new TextBlock();
            unit.Text = "  " + (unitLabel ?? "");
            unit.Foreground = new SolidColorBrush(Color.FromRgb(184, 194, 208));
            unit.FontSize = 12;
            unit.Margin = new Thickness(0, 0, 14, 0);
            unit.VerticalAlignment = VerticalAlignment.Center;
            row.Children.Add(unit);

            Button confirm = MakeButton(ToolbarText, Color.FromRgb(37, 99, 235), Colors.White);
            AutomationProperties.SetAutomationId(confirm, "dsh-shot-confirm");
            confirm.Click += delegate { if (selection.HasValue) Confirm(); };
            row.Children.Add(confirm);

            Button cancel = MakeButton(CancelText, Color.FromRgb(53, 59, 71), Colors.White);
            AutomationProperties.SetAutomationId(cancel, "dsh-shot-cancel");
            cancel.Margin = new Thickness(6, 0, 0, 0);
            cancel.Click += delegate { Cancel("user"); };
            row.Children.Add(cancel);
            toolbar.Child = row;
            chrome.Children.Add(toolbar);

            Loaded += OnLoaded;
            PreviewKeyDown += OnPreviewKeyDown;
            PreviewMouseRightButtonDown += OnPreviewRightDown;
            Closed += OnClosed;
            lastActivity = clock.ElapsedMilliseconds;

            timer = new DispatcherTimer();
            timer.Interval = TimeSpan.FromMilliseconds(250);
            timer.Tick += OnTick;
            timer.Start();
        }

        private string ToolbarText { get; set; }
        private string CancelText { get; set; }

        private static Button MakeButton(string text, Color background, Color foreground)
        {
            Button button = new Button();
            button.Content = text ?? "";
            button.Foreground = new SolidColorBrush(foreground);
            button.Background = new SolidColorBrush(background);
            button.BorderThickness = new Thickness(0);
            button.Padding = new Thickness(12, 5, 12, 5);
            button.FontSize = 13;
            button.FontFamily = new FontFamily("Microsoft YaHei UI, Segoe UI");
            button.Cursor = Cursors.Hand;
            button.Focusable = true;
            button.VerticalAlignment = VerticalAlignment.Center;
            return button;
        }

        private void OnLoaded(object sender, RoutedEventArgs e)
        {
            Activate();
            surface.Focus();
            StartStdinWatch();
            LayoutChrome();
            Dispatcher.BeginInvoke(new Action(delegate { LayoutChrome(); surface.Focus(); }), DispatcherPriority.ApplicationIdle);
        }

        private void StartStdinWatch()
        {
            Task.Run(async delegate
            {
                try
                {
                    string line = await Console.In.ReadLineAsync();
                    if (line != null && line.Trim().Equals("cancel", StringComparison.OrdinalIgnoreCase))
                    {
                        await Dispatcher.InvokeAsync(new Action(delegate { Cancel("host"); }));
                    }
                }
                catch { }
            });
        }

        private void OnPreviewKeyDown(object sender, KeyEventArgs e)
        {
            lastActivity = clock.ElapsedMilliseconds;
            if (e.Key == Key.Escape)
            {
                Cancel("user");
                e.Handled = true;
                return;
            }
            if (e.Key == Key.Enter && selection.HasValue)
            {
                if (!(Keyboard.FocusedElement is Button))
                {
                    Confirm();
                    e.Handled = true;
                }
            }
        }

        private void OnRightDown(object sender, MouseButtonEventArgs e)
        {
            Cancel("user");
            e.Handled = true;
        }

        private void OnPreviewRightDown(object sender, MouseButtonEventArgs e)
        {
            Cancel("user");
            e.Handled = true;
        }

        private void OnMouseDown(object sender, MouseButtonEventArgs e)
        {
            lastActivity = clock.ElapsedMilliseconds;
            if (e.ChangedButton != MouseButton.Left) return;
            Point dip = e.GetPosition(surface);
            Point physical = surface.ToPhysical(dip);
            startPhysical = physical;
            startSelection = selection.HasValue ? selection.Value : Rect.Empty;
            gestureHandle = -1;
            if (selection.HasValue)
            {
                int hit = surface.HitHandle(dip);
                if (hit >= 0)
                {
                    gesture = "resize";
                    gestureHandle = hit;
                }
                else if (surface.ToDip(selection.Value).Contains(dip))
                {
                    gesture = "move";
                }
                else
                {
                    gesture = "draw";
                    selection = new Rect(physical, new Size(0, 0));
                }
            }
            else
            {
                gesture = "draw";
                selection = new Rect(physical, new Size(0, 0));
            }
            surface.CaptureMouse();
            UpdateSelectionVisuals();
            e.Handled = true;
        }

        private void OnMouseMove(object sender, MouseEventArgs e)
        {
            lastActivity = clock.ElapsedMilliseconds;
            Point dip = e.GetPosition(surface);
            if (gesture == null)
            {
                if (!selection.HasValue)
                {
                    surface.Cursor = Cursors.Cross;
                    return;
                }
                int hoverHandle = surface.HitHandle(dip);
                if (hoverHandle == 0 || hoverHandle == 4) surface.Cursor = Cursors.SizeNWSE;
                else if (hoverHandle == 2 || hoverHandle == 6) surface.Cursor = Cursors.SizeNESW;
                else if (hoverHandle == 1 || hoverHandle == 5) surface.Cursor = Cursors.SizeNS;
                else if (hoverHandle == 3 || hoverHandle == 7) surface.Cursor = Cursors.SizeWE;
                else if (surface.ToDip(selection.Value).Contains(dip)) surface.Cursor = Cursors.SizeAll;
                else surface.Cursor = Cursors.Cross;
                return;
            }
            Point physical = surface.ToPhysical(dip);
            if (gesture == "draw")
            {
                double left = Math.Min(startPhysical.X, physical.X);
                double top = Math.Min(startPhysical.Y, physical.Y);
                double right = Math.Max(startPhysical.X, physical.X);
                double bottom = Math.Max(startPhysical.Y, physical.Y);
                selection = new Rect(Math.Round(left), Math.Round(top), Math.Round(right - left), Math.Round(bottom - top));
            }
            else if (gesture == "move")
            {
                double dx = physical.X - startPhysical.X;
                double dy = physical.Y - startPhysical.Y;
                double nx = Math.Max(0, Math.Min(pixelWidth - startSelection.Width, startSelection.X + dx));
                double ny = Math.Max(0, Math.Min(pixelHeight - startSelection.Height, startSelection.Y + dy));
                selection = new Rect(Math.Round(nx), Math.Round(ny), startSelection.Width, startSelection.Height);
            }
            else if (gesture == "resize")
            {
                double left = startSelection.Left;
                double top = startSelection.Top;
                double right = startSelection.Right;
                double bottom = startSelection.Bottom;
                if (gestureHandle == 0 || gestureHandle == 6 || gestureHandle == 7)
                    left = Math.Max(0, Math.Min(startSelection.Right - MinSize, physical.X));
                if (gestureHandle == 2 || gestureHandle == 3 || gestureHandle == 4)
                    right = Math.Min(pixelWidth, Math.Max(startSelection.Left + MinSize, physical.X));
                if (gestureHandle == 0 || gestureHandle == 1 || gestureHandle == 2)
                    top = Math.Max(0, Math.Min(startSelection.Bottom - MinSize, physical.Y));
                if (gestureHandle == 4 || gestureHandle == 5 || gestureHandle == 6)
                    bottom = Math.Min(pixelHeight, Math.Max(startSelection.Top + MinSize, physical.Y));
                selection = new Rect(Math.Round(left), Math.Round(top), Math.Round(right - left), Math.Round(bottom - top));
            }
            UpdateSelectionVisuals();
        }

        private void OnMouseUp(object sender, MouseButtonEventArgs e)
        {
            lastActivity = clock.ElapsedMilliseconds;
            if (gesture == null) return;
            gesture = null;
            surface.ReleaseMouseCapture();
            if (selection.HasValue && (selection.Value.Width < MinSize || selection.Value.Height < MinSize))
                selection = null;
            UpdateSelectionVisuals();
            e.Handled = true;
        }

        private void UpdateSelectionVisuals()
        {
            surface.Selection = selection;
            if (selection.HasValue)
            {
                dimensionText.Text = String.Format("{0} \u00D7 {1}", (int)selection.Value.Width, (int)selection.Value.Height);
                toolbar.Visibility = Visibility.Visible;
                hint.Visibility = Visibility.Collapsed;
            }
            else
            {
                toolbar.Visibility = Visibility.Collapsed;
                hint.Visibility = Visibility.Visible;
            }
            LayoutChrome();
        }

        private void LayoutChrome()
        {
            if (chrome == null || ActualWidth <= 0) return;
            hint.Measure(new Size(ActualWidth - 32, Double.PositiveInfinity));
            double hx = Math.Max(8, (ActualWidth - hint.DesiredSize.Width) / 2.0);
            double hy = 26;
            Canvas.SetLeft(hint, hx);
            Canvas.SetTop(hint, hy);

            if (selection.HasValue)
            {
                toolbar.Measure(new Size(Double.PositiveInfinity, Double.PositiveInfinity));
                Rect r = surface.ToDip(selection.Value);
                double width = toolbar.DesiredSize.Width;
                double height = toolbar.DesiredSize.Height;
                double x = Math.Max(8, Math.Min(ActualWidth - width - 8, r.Left));
                double y = r.Top - height - 8;
                if (y < 8) y = Math.Min(ActualHeight - height - 8, r.Bottom + 8);
                if (y < 8) y = 8;
                Canvas.SetLeft(toolbar, x);
                Canvas.SetTop(toolbar, y);
            }
        }

        private void OnTick(object sender, EventArgs e)
        {
            if (finished) return;
            long now = clock.ElapsedMilliseconds;
            if (idleMs > 0 && now - lastActivity >= idleMs)
            {
                Cancel("timeout");
                return;
            }
            if (parentPid > 0)
            {
                try
                {
                    Process parent = Process.GetProcessById(parentPid);
                    if (parent.HasExited) Cancel("parent");
                }
                catch { Cancel("parent"); }
            }
        }

        private void Confirm()
        {
            if (finished || !selection.HasValue) return;
            Rect s = selection.Value;
            int x = Math.Max(0, Math.Min(pixelWidth - 1, (int)Math.Round(s.X)));
            int y = Math.Max(0, Math.Min(pixelHeight - 1, (int)Math.Round(s.Y)));
            int w = Math.Max(1, Math.Min(pixelWidth - x, (int)Math.Round(s.Width)));
            int h = Math.Max(1, Math.Min(pixelHeight - y, (int)Math.Round(s.Height)));
            SelectedRect = new Int32Rect(x, y, w, h);
            Reason = "confirmed";
            Confirmed = true;
            Finish();
        }

        public void Cancel(string why)
        {
            if (finished) return;
            Reason = why ?? "cancelled";
            Confirmed = false;
            Finish();
        }

        private void Finish()
        {
            finished = true;
            gesture = null;
            timer.Stop();
            try { surface.ReleaseMouseCapture(); } catch { }
            try { Close(); } catch { }
        }

        private void OnClosed(object sender, EventArgs e)
        {
            finished = true;
            timer.Stop();
            if (Reason == "cancelled") Reason = "closed";
        }
    }
}
'@

function Write-Result($value) {
  $json = $value | ConvertTo-Json -Depth 6 -Compress
  [Console]::Out.WriteLine($json)
}

function Convert-BitmapToBase64([System.Drawing.Bitmap]$bitmap) {
  $stream = New-Object System.IO.MemoryStream
  try {
    $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
    return [Convert]::ToBase64String($stream.ToArray())
  } finally {
    $stream.Dispose()
  }
}

function Convert-BitmapToWpfSource([System.Drawing.Bitmap]$bitmap) {
  $stream = New-Object System.IO.MemoryStream
  try {
    $bitmap.Save($stream, [System.Drawing.Imaging.ImageFormat]::Png)
    $stream.Position = 0
    $image = New-Object System.Windows.Media.Imaging.BitmapImage
    $image.BeginInit()
    $image.CacheOption = [System.Windows.Media.Imaging.BitmapCacheOption]::OnLoad
    $image.StreamSource = $stream
    $image.EndInit()
    $image.Freeze()
    return $image
  } finally {
    $stream.Dispose()
  }
}

function Copy-ScreenArea([int]$left, [int]$top, [int]$width, [int]$height) {
  if ($width -le 0 -or $height -le 0) { throw 'empty capture rect' }
  $bitmap = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  try {
    $graphics.CopyFromScreen($left, $top, 0, 0, (New-Object System.Drawing.Size($width, $height)), [System.Drawing.CopyPixelOperation]::SourceCopy)
  } catch {
    $graphics.Dispose()
    $bitmap.Dispose()
    throw
  }
  $graphics.Dispose()
  return $bitmap
}

function Restore-DshWindow([IntPtr]$handle, [bool]$wasMaximized, [bool]$wasVisible) {
  if ($handle -eq [IntPtr]::Zero -or -not $wasVisible) { return }
  $show = if ($wasMaximized) { 3 } else { 1 }
  [void][DshShot.Win32]::ShowWindow($handle, $show)
  Start-Sleep -Milliseconds 140
  [void][DshShot.Win32]::SetForegroundWindow($handle)
  Start-Sleep -Milliseconds 70
}

try {
  if ([string]::IsNullOrWhiteSpace($RequestBase64)) { throw 'missing request' }
  $requestJson = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($RequestBase64))
  $request = $requestJson | ConvertFrom-Json

  Add-Type -AssemblyName System.Drawing
  Add-Type -AssemblyName System.Windows.Forms
  Add-Type -AssemblyName PresentationFramework
  Add-Type -AssemblyName PresentationCore
  Add-Type -AssemblyName WindowsBase
  $references = @(
    [System.Windows.Window].Assembly.Location,
    [System.Windows.Media.Visual].Assembly.Location,
    [System.Windows.DependencyObject].Assembly.Location,
    [System.Xaml.XamlReader].Assembly.Location,
    [System.Windows.Automation.AutomationProperties].Assembly.Location,
    [System.Diagnostics.Process].Assembly.Location,
    [System.Xml.XmlDocument].Assembly.Location,
    [System.Linq.Enumerable].Assembly.Location
  ) | Select-Object -Unique
  Add-Type -TypeDefinition $nativeAndOverlay -ReferencedAssemblies $references | Out-Null

  [DshShot.Win32]::EnableDpiAwareness()

  $action = [string]$request.action
  if ($action -eq 'probe') {
    Write-Result @{
      ok = $true; kind = 'probe'; pid = $PID
      powershell = $PSVersionTable.PSVersion.ToString()
    }
    exit 0
  }
  if ($action -eq 'capture-window') {
    $title = [string]$request.windowTitle
    $handle = [DshShot.Win32]::FindWindowByTitle($title)
    if ($handle -eq [IntPtr]::Zero) {
      Write-Result @{ ok = $false; code = 'WINDOW_NOT_FOUND'; message = 'DSH window was not found.' }
      exit 0
    }
    $client = New-Object DshShot.Win32+RECT
    if (-not [DshShot.Win32]::GetClientRect($handle, [ref]$client)) { throw 'cannot read DSH client rectangle' }
    $point = New-Object DshShot.Win32+POINT
    $point.X = 0
    $point.Y = 0
    if (-not [DshShot.Win32]::ClientToScreen($handle, [ref]$point)) { throw 'cannot locate DSH client area' }
    $width = $client.Right - $client.Left
    $height = $client.Bottom - $client.Top
    $bitmap = Copy-ScreenArea $point.X $point.Y $width $height
    try {
      $encoded = Convert-BitmapToBase64 $bitmap
      Write-Result @{
        ok = $true; kind = 'window'; width = $bitmap.Width; height = $bitmap.Height
        dataUrl = "data:image/png;base64,$encoded"
      }
    } finally {
      $bitmap.Dispose()
    }
    exit 0
  }

  if ($action -eq 'select-desktop') {
    $title = [string]$request.windowTitle
    $labels = $request.labels
    $idleMs = if ($request.idleMs -and [int]$request.idleMs -gt 0) { [int]$request.idleMs } else { 180000 }
    $hideDelayMs = if ($request.hideDelayMs -and [int]$request.hideDelayMs -ge 0) { [int]$request.hideDelayMs } else { 350 }
    $parentPid = if ($request.parentPid) { [int]$request.parentPid } else { 0 }
    $handle = [DshShot.Win32]::FindWindowByTitle($title)
    if ($handle -eq [IntPtr]::Zero) {
      Write-Result @{ ok = $false; code = 'WINDOW_NOT_FOUND'; message = 'DSH window was not found.' }
      exit 0
    }

    $wasVisible = [DshShot.Win32]::IsWindowVisible($handle)
    $wasMaximized = [DshShot.Win32]::IsZoomed($handle)
    $hidden = $false
    $bitmap = $null
    $window = $null
    $confirmed = $false
    $reason = 'cancelled'
    $selected = $null

    try {
      [void][DshShot.Win32]::ShowWindow($handle, 0)
      $hidden = $true
      [void][DshShot.Win32]::DwmFlush()
      Start-Sleep -Milliseconds $hideDelayMs

      $screen = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
      $bitmap = Copy-ScreenArea $screen.X $screen.Y $screen.Width $screen.Height
      $wpfImage = Convert-BitmapToWpfSource $bitmap
      $window = New-Object DshShot.SelectionWindow(
        $wpfImage, $idleMs, $parentPid,
        [string]$labels.hint, [string]$labels.confirm, [string]$labels.cancel, [string]$labels.unit
      )
      [void]$window.ShowDialog()
      $confirmed = [bool]$window.Confirmed
      $reason = [string]$window.Reason
      if ($confirmed) {
        $selected = $window.SelectedRect
      }
    } finally {
      if ($window -ne $null) {
        try { $window.Close() } catch { }
      }
      Restore-DshWindow $handle $wasMaximized $wasVisible
    }

    if (-not $confirmed -or $selected -eq $null) {
      if ($bitmap -ne $null) { $bitmap.Dispose() }
      Write-Result @{ ok = $true; kind = 'desktop'; cancelled = $true; reason = $reason }
      exit 0
    }

    try {
      $rect = New-Object System.Drawing.Rectangle($selected.X, $selected.Y, $selected.Width, $selected.Height)
      $cropped = $bitmap.Clone($rect, $bitmap.PixelFormat)
      try {
        $encoded = Convert-BitmapToBase64 $cropped
        Write-Result @{
          ok = $true; kind = 'desktop'; cancelled = $false
          width = $selected.Width; height = $selected.Height
          sourceWidth = $bitmap.Width; sourceHeight = $bitmap.Height
          rect = @{ x = $selected.X; y = $selected.Y; width = $selected.Width; height = $selected.Height }
          dataUrl = "data:image/png;base64,$encoded"
        }
      } finally {
        $cropped.Dispose()
      }
    } finally {
      $bitmap.Dispose()
    }
    exit 0
  }

  throw "unknown action: $action"
} catch {
  $message = [string]$_.Exception.Message
  if ($message.Length -gt 800) { $message = $message.Substring(0, 800) }
  Write-Result @{ ok = $false; code = 'HELPER_ERROR'; message = $message }
  exit 1
}
