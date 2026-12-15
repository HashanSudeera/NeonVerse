<style>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@600&display=swap');
.neon-title { font-family: 'Orbitron', sans-serif; color: #00d2ff; }
</style>

# <span class="neon-title">NEONVERSE</span>

[![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://r3f.docs.pmnd.rs/getting-started/introduction)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Blender](https://img.shields.io/badge/Blender-F5792A?style=for-the-badge&logo=blender&logoColor=white)](https://www.blender.org/)


**NEONVERSE** is an interactive 3D movie ticket booking web application designed to deliver the best possible seat-selection experience.

On typical movie booking websites, you pick a seat from a flat 2D chart without knowing what the screen will actually look like from that spot. NeonVerse solves this problem with a custom-built 3D Cinema Hall model. You can freely interact with the virtual theater, preview the exact Point of View (POV) of the screen from any seat, and book your tickets with complete confidence.

---

## <img src="https://api.iconify.design/lucide/rocket.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> Live Demo

The application is live and hosted on **Hostinger**:

<img src="https://api.iconify.design/lucide/external-link.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> [**https://loving-lavenderblush-dotterel-86.hostingersite.com/**](https://loving-lavenderblush-dotterel-86.hostingersite.com/)

> <img src="https://api.iconify.design/lucide/alert-triangle.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> **Best Viewed On:** Desktop & Laptop computers with hardware acceleration enabled. Mobile devices are not optimized at this time.

---

## <img src="https://api.iconify.design/lucide/clapperboard.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> 3D Cinema Hall Model (Blender)

The centerpiece of **NeonVerse** is a custom **3D Cinema Hall** designed and modeled from scratch using **Blender**.

Material View : 
![NeonVerse 3D Seat POV](./public/README%20images/cinamahall%20materialview.png)

Rendered View
![NeonVerse 3D Seat POV](./public/README%20images/cinamahall%20renderview1.png)

![NeonVerse 3D Seat POV](./public/README%20images/cinamahall%20renderview2.png)



- **3D Modeling & Scene Design:** Created in **Blender** with custom geometry, seating layout, screen structure, and neon-inspired lighting accents.
- **WebGL Integration:** Exported for the web and rendered in real time using **Three.js**, **`@react-three/fiber`**, and **`@react-three/drei`**.

---

## <img src="https://api.iconify.design/lucide/target.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> Key Features

- <img src="https://api.iconify.design/lucide/clapperboard.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> **Custom 3D Cinema Hall** – Explore an original 3D cinema environment crafted in Blender and rendered in real time via WebGL.
- <img src="https://api.iconify.design/lucide/monitor.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> **Desktop & Laptop Experience** – Specifically designed and optimized for desktop and laptop displays *(mobile support coming in future updates)*.
- <img src="https://api.iconify.design/lucide/palette.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> **Neon-Inspired Design** – Modern glowing aesthetics styled with **Tailwind CSS v4** and **Lucide** icons.
- <img src="https://api.iconify.design/lucide/zap.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> **Fast State Management** – Lightweight, reactive state handling powered by **Zustand**.
- <img src="https://api.iconify.design/lucide/rocket.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> **Modern Tooling** – Built with **React 19**, **Vite 8**.
- <img src="https://api.iconify.design/lucide/globe.svg?color=%2338bdf8" width="16" height="16" align="absmiddle" /> **Production-Ready Hosting** – Deployed and served via **Hostinger**.

---

## <img src="https://api.iconify.design/lucide/wrench.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> Tech Stack & Libraries

### Core & 3D Graphics

| Technology | Version | Purpose |
| :--- | :--- | :--- |
| **React & React DOM** | `^19.3.1` | Core UI library for building interactive components |
| **Three.js** | `^0.187.0` | 3D graphics engine for WebGL rendering |
| **@react-three/fiber** | `^9.8.2` | React renderer for Three.js |
| **@react-three/drei** | `^10.7.9` | Useful helpers, controls, and abstractions for React Three Fiber |
| **Blender** | 3D Tool | Used to model and design the custom 3D cinema hall |

### State, Styling & UI

| Technology | Version | Purpose |
| :--- | :--- | :--- |
| **Zustand** | `^5.1.0` | Lightweight and fast state management |
| **Tailwind CSS** | `^4.3.5` | Utility-first CSS framework (`@tailwindcss/vite`) |
| **Lucide React** | `^1.91.0` | Clean, customizable icon library |

### Build & Development Tools

| Technology | Version | Purpose |
| :--- | :--- | :--- |
| **Vite** | `^8.4.0` | Next-generation frontend build tool & dev server |
| **@vitejs/plugin-react** | `^6.3.0` | Official Vite plugin for React |
| **Oxlint** | `^1.94.0` | High-performance JavaScript/TypeScript linter |

---

## <img src="https://api.iconify.design/lucide/folder-tree.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> Project Structure

```text
NeonVerse/
├── public/     (3D Model glb file and Movie images)
├── src/
│   ├── assets/             # Media, textures, and visual resources
│   ├── components/         # Reusable React & 3D scene components
│   ├── store/              # Zustand state stores
│   ├── App.jsx             # Root application component
│   └── main.jsx            # Application entry point
├── .gitignore              # Git ignore rules
├── index.html              # Main HTML template
├── package.json            # Dependencies and npm scripts
├── vite.config.js          # Vite & Tailwind configuration
└── README.md               # Project documentation
```

---

## <img src="https://api.iconify.design/lucide/settings.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> Getting Started

Follow these steps to run **NeonVerse** locally on your machine.

### Prerequisites

Make sure you have the following installed:

- **Node.js** (v18 or higher recommended)
- **npm** or **yarn**

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/HashanSudeera/NeonVerse.git
   ```

2. **Navigate to the project directory**

   ```bash
   cd NeonVerse
   ```

3. **Install dependencies**

   ```bash
   npm install
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

5. Open your browser on your **desktop or laptop** and visit `http://localhost:5173` (or the port shown in your terminal).

---


## <img src="https://api.iconify.design/lucide/file-text.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> License

This project is open-source and available under the [MIT License](LICENSE).

---

## <img src="https://api.iconify.design/lucide/code-2.svg?color=%2338bdf8" width="22" height="22" align="absmiddle" /> Author

**Hashan Sudeera**

- GitHub: [@HashanSudeera](https://github.com/HashanSudeera)