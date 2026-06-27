# NetArch - Network Architecture Tool

Ein interaktives Tool zur Planung und Visualisierung von Netzwerk-Architekturen direkt im Browser.

## 🚀 Live Demo

Die App ist verfügbar unter: **https://lordsimon414.github.io/netarch/**

## ✨ Features

- **Drag & Drop**: Komponenten per Drag & Drop platzieren
- **Verbindungen**: Einfaches Verbinden von Komponenten
- **Konfiguration**: Detaillierte Einstellungen für jede Komponente
- **Auto-Layout**: Automatische Anordnung nach Typ
- **Dunkel/Hell Modus**: Thema umschalten
- **Daten-Persistenz**: Automatisches Speichern im Browser (localStorage)
- **Export**: SVG, Excel, PDF Export
- **Statistiken**: Übersicht über alle Komponenten

## 📦 Unterstützte Komponenten

- 🖥️ Server
- 💻 Virtuelle Maschine
- 🐳 Docker Container
- 🔄 Switch
- 📡 Router
- 🛡️ Firewall
- ⚡ Load Balancer
- 💾 Storage / NAS
- 🔳 Kubernetes
- ☁️ Cloud Node

## 🛠️ Technische Details

- **Framework**: React 18
- **Styling**: Inline CSS
- **Icons**: Lucide React
- **Excel Export**: xlsx.js
- **Drag & Drop**: Native React
- **Persistenz**: localStorage

## 📥 Installation (für lokale Entwicklung)

Falls du die App lokal entwickeln möchtest:

```bash
# Klone das Repository
git clone https://github.com/lordsimon414/netarch.git
cd netarch

# Installiere Abhängigkeiten (falls nötig)
npm install

# Für GitHub Pages: Einfach index.html im Browser öffnen
# Oder einen lokalen Server starten:
python -m http.server 8000
```

Dann öffne: http://localhost:8000

## 🎨 Verwendung

1. **Komponenten hinzufügen**: Ziehe Komponenten aus der linken Leiste auf die Arbeitsfläche
2. **Verbindungen erstellen**: Klicke auf den farbigen Kreis (rechts) einer Komponente, dann auf die Zielkomponente
3. **Komponenten konfigurieren**: Klicke auf eine Komponente, um ihre Eigenschaften im rechten Panel zu bearbeiten
4. **Verbindungen konfigurieren**: Klicke auf eine Verbindung, um Bandbreite, Latenz und Typ zu bearbeiten
5. **Speichern**: Die App speichert automatisch alle Änderungen im Browser
6. **Exportieren**: Nutze die Buttons in der Toolbar für SVG, Excel oder PDF Export

## 📊 Screenshots

![NetArch Screenshot](https://img.shields.io/badge/NetArch-Netzwerk--Tool-blue?style=for-the-badge)

## 🤝 Mitwirken

Pull Requests sind willkommen! Für größere Änderungen bitte zuerst ein Issue erstellen.

## 📄 Lizenz

MIT License - Siehe [LICENSE](LICENSE) Datei.
