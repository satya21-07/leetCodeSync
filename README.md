# LeetCode Sync Extension

![LeetCode Sync Extension](https://raw.githubusercontent.com/user/leetcode-sync-extension/main/src/assets/icons/icon-128.png)

Automatically sync your accepted LeetCode solutions to GitHub. Track your progress with stats, streaks, and heatmaps right from your browser. 

## 🚀 Features

- **Automatic Sync**: Submits your accepted LeetCode solutions directly to your linked GitHub repository.
- **Progress Tracking**: View your stats, streaks, and problem-solving heatmaps directly from the extension popup.
- **Seamless Integration**: Runs automatically in the background using Manifest V3 and Chrome Extensions API.

## 🛠️ Technologies Used

- **Angular 17**: For building a responsive and modular user interface in the extension popup.
- **TailwindCSS**: For rapid, clean, and modern styling of the application.
- **Chrome Extensions API (Manifest V3)**: For deep integration with the browser, managing background service workers, storage, and cross-origin requests.
- **TypeScript**: Ensures type safety and cleaner code architecture.

## 📥 Installation (For Users)

Since this extension might not be published on the Chrome Web Store yet, you can install it manually by following these steps:

1. **Download the Extension**: Download the latest release or clone this repository to your local machine.
2. **Build the Project** (If cloned from source):
   ```bash
   npm install
   npm run build
   ```
3. **Load Unpacked Extension**:
   - Open Google Chrome and go to `chrome://extensions/`
   - Enable **Developer mode** (toggle in the top right corner).
   - Click on **Load unpacked**.
   - Select the `dist/` folder that was generated after the build.
4. **Setup**:
   - Click on the extension icon in your toolbar.
   - Follow the prompts to authenticate with GitHub and select a repository where your solutions will be synced.

## 🧑‍💻 Development

If you wish to contribute or modify this extension, you can easily set up the development environment.

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/leetcode-sync-extension.git
   cd leetcode-sync-extension
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run watch
   ```
   *This command will build the extension and watch for file changes, continuously outputting to the `dist/` directory.*

4. **Load into Chrome**: Follow the *Load Unpacked Extension* steps above, selecting the `dist/` folder. Chrome will automatically update the extension whenever you make code changes and save (you might need to close and reopen the popup or reload the extension from `chrome://extensions/` for background script changes).

## 🧠 How It Works

1. **Content Script (`content.js`)**: Runs on `leetcode.com`. It listens for successful code submissions.
2. **Background Service Worker (`background.js`)**: Once a solution is accepted, the content script messages the background worker. The background worker uses the GitHub API to push the solution file to the user's selected repository.
3. **Popup Interface**: Built with Angular, it provides users a way to authenticate, view their current stats, and manage settings.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
