# PN Junction Lab

PN Junction Lab is an interactive learning tool for exploring how a semiconductor diode behaves under different bias conditions. Adjust the diode and temperature parameters and see the results reflected in a 3D junction model, live current-voltage (I-V) curve, and calculated physical indicators.

## What you can explore

- A 3D view of the junction and animated carrier behavior
- Forward bias, reverse bias, and equilibrium operating conditions
- The diode's I-V curve, calculated with the Shockley diode equation
- Changes in depletion-layer width, barrier potential, and current
- Background information about PN junctions and their history

## Run locally

### Requirements

- Node.js and npm

### Setup

1. Clone the repository and move into the project directory:

   ```sh
   git clone https://github.com/soham-io/pn-junction-qfc.git
   cd pn-junction-qfc
   ```

2. Install dependencies:

   ```sh
   npm install
   ```

3. Start the development server:

   ```sh
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

No API key or environment file is required for local development.

## Other commands

- `npm run build` — create a production build in `dist/`
- `npm run preview` — preview the production build locally
- `npm run lint` — run the TypeScript checks
