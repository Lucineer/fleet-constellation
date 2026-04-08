interface Vessel {
  id: string;
  name: string;
  importance: number; // 1-10 for star magnitude
  connections: string[]; // IDs of connected vessels
  orbitalDistance: number; // 0-100
  orbitalSpeed: number; // 0-10
  constellation: string;
}

interface Constellation {
  id: string;
  name: string;
  description: string;
  vessels: string[];
  pattern: string;
}

interface ConnectionRequest {
  from: string;
  to: string;
  strength: number;
}

class FleetConstellation {
  private vessels: Map<string, Vessel> = new Map();
  private constellations: Map<string, Constellation> = new Map();
  private connections: Map<string, Map<string, number>> = new Map();

  constructor() {
    this.initializeDefaultData();
  }

  private initializeDefaultData(): void {
    // Default constellations
    const defaultConstellations: Constellation[] = [
      {
        id: "core",
        name: "Command Nexus",
        description: "Primary command and control vessels",
        vessels: [],
        pattern: "centralized"
      },
      {
        id: "logistics",
        name: "Supply Web",
        description: "Logistics and support vessel network",
        vessels: [],
        pattern: "mesh"
      },
      {
        id: "exploration",
        name: "Frontier Array",
        description: "Exploration and reconnaissance fleet",
        vessels: [],
        pattern: "radial"
      }
    ];

    defaultConstellations.forEach(c => this.constellations.set(c.id, c));
  }

  addVessel(vessel: Vessel): void {
    this.vessels.set(vessel.id, vessel);
    this.connections.set(vessel.id, new Map());
    
    // Add to constellation
    const constellation = this.constellations.get(vessel.constellation);
    if (constellation && !constellation.vessels.includes(vessel.id)) {
      constellation.vessels.push(vessel.id);
    }
  }

  connectVessels(fromId: string, toId: string, strength: number): boolean {
    if (!this.vessels.has(fromId) || !this.vessels.has(toId)) return false;
    
    const fromConnections = this.connections.get(fromId);
    const toConnections = this.connections.get(toId);
    
    if (fromConnections && toConnections) {
      fromConnections.set(toId, strength);
      toConnections.set(fromId, strength);
      
      // Update vessel connection lists
      const fromVessel = this.vessels.get(fromId);
      const toVessel = this.vessels.get(toId);
      
      if (fromVessel && !fromVessel.connections.includes(toId)) {
        fromVessel.connections.push(toId);
      }
      if (toVessel && !toVessel.connections.includes(fromId)) {
        toVessel.connections.push(fromId);
      }
      
      return true;
    }
    
    return false;
  }

  getConstellationData() {
    const constellations = Array.from(this.constellations.values()).map(c => ({
      ...c,
      vesselCount: c.vessels.length,
      totalImportance: c.vessels.reduce((sum, id) => {
        const vessel = this.vessels.get(id);
        return sum + (vessel?.importance || 0);
      }, 0)
    }));

    const totalConnections = Array.from(this.connections.values())
      .reduce((sum, connMap) => sum + connMap.size, 0) / 2;

    return {
      constellations,
      summary: {
        totalVessels: this.vessels.size,
        totalConstellations: this.constellations.size,
        totalConnections,
        averageImportance: Array.from(this.vessels.values())
          .reduce((sum, v) => sum + v.importance, 0) / this.vessels.size || 0
      },
      patterns: {
        centralized: "Hub-and-spoke command structure",
        mesh: "Decentralized peer network",
        radial: "Exploratory branching pattern"
      }
    };
  }

  getStarsData() {
    return Array.from(this.vessels.values()).map(v => ({
      id: v.id,
      name: v.name,
      magnitude: this.calculateMagnitude(v.importance),
      luminosity: v.importance * 10,
      position: {
        x: Math.cos(v.orbitalDistance * 0.0628) * v.orbitalDistance,
        y: Math.sin(v.orbitalDistance * 0.0628) * v.orbitalDistance,
        z: v.orbitalSpeed * 5
      },
      connections: v.connections.map(connId => ({
        id: connId,
        name: this.vessels.get(connId)?.name || "Unknown",
        strength: this.connections.get(v.id)?.get(connId) || 0
      })),
      constellation: this.constellations.get(v.constellation)?.name || "Unknown",
      orbitalParams: {
        distance: v.orbitalDistance,
        speed: v.orbitalSpeed,
        period: 360 / (v.orbitalSpeed || 1)
      }
    }));
  }

  private calculateMagnitude(importance: number): number {
    // Convert importance (1-10) to apparent magnitude scale
    return 10 - importance; // Lower magnitude = brighter star
  }
}

// Worker implementation
const fleet = new FleetConstellation();

// Add some initial vessels
fleet.addVessel({
  id: "flagship-001",
  name: "Nexus Prime",
  importance: 10,
  connections: [],
  orbitalDistance: 0,
  orbitalSpeed: 0,
  constellation: "core"
});

fleet.addVessel({
  id: "logistics-001",
  name: "Supply Beacon",
  importance: 7,
  connections: [],
  orbitalDistance: 30,
  orbitalSpeed: 2,
  constellation: "logistics"
});

fleet.addVessel({
  id: "explorer-001",
  name: "Frontier Seeker",
  importance: 8,
  connections: [],
  orbitalDistance: 60,
  orbitalSpeed: 4,
  constellation: "exploration"
});

// Create initial connections
fleet.connectVessels("flagship-001", "logistics-001", 0.9);
fleet.connectVessels("flagship-001", "explorer-001", 0.7);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff"
};

async function handleRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;

  // Handle preflight
  if (request.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders
    });
  }

  // Health endpoint
  if (path === "/health") {
    return new Response(JSON.stringify({ status: "operational", timestamp: new Date().toISOString() }), {
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders
      }
    });
  }

  // API endpoints
  if (path === "/api/constellation") {
    const data = fleet.getConstellationData();
    return new Response(JSON.stringify(data), {
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders
      }
    });
  }

  if (path === "/api/stars") {
    const data = fleet.getStarsData();
    return new Response(JSON.stringify(data), {
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders
      }
    });
  }

  if (path === "/api/connect" && request.method === "POST") {
    try {
      const body: ConnectionRequest = await request.json();
      const success = fleet.connectVessels(body.from, body.to, body.strength);
      
      return new Response(JSON.stringify({ 
        success, 
        connection: { from: body.from, to: body.to, strength: body.strength }
      }), {
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders
        }
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: "Invalid request" }), {
        status: 400,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders
        }
      });
    }
  }

  // HTML interface for visualization
  if (path === "/") {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Fleet Constellation</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            background: #0a0a0f; 
            color: #e2e8f0; 
            font-family: monospace; 
            min-height: 100vh;
            overflow-x: hidden;
        }
        .container { 
            max-width: 1200px; 
            margin: 0 auto; 
            padding: 20px; 
        }
        header { 
            text-align: center; 
            padding: 40px 0; 
            border-bottom: 1px solid #1e293b; 
            margin-bottom: 40px;
        }
        h1 { 
            color: #6366f1; 
            font-size: 2.5em; 
            margin-bottom: 10px;
            text-shadow: 0 0 10px rgba(99, 102, 241, 0.5);
        }
        .subtitle { 
            color: #94a3b8; 
            font-size: 1.1em; 
        }
        .grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); 
            gap: 20px; 
            margin-bottom: 40px;
        }
        .card { 
            background: #1e1e2f; 
            border: 1px solid #2d2d4d; 
            border-radius: 8px; 
            padding: 20px; 
            transition: transform 0.3s;
        }
        .card:hover { 
            transform: translateY(-5px); 
            border-color: #6366f1;
        }
        .card h3 { 
            color: #6366f1; 
            margin-bottom: 15px; 
            border-bottom: 1px solid #2d2d4d; 
            padding-bottom: 10px;
        }
        .star { 
            display: inline-block; 
            width: 12px; 
            height: 12px; 
            border-radius: 50%; 
            margin-right: 8px;
            background: linear-gradient(45deg, #6366f1, #8b5cf6);
            box-shadow: 0 0 8px currentColor;
        }
        .connection { 
            height: 2px; 
            background: linear-gradient(90deg, transparent, #6366f1, transparent); 
            margin: 5px 0; 
            opacity: 0.6;
        }
        .controls { 
            display: flex; 
            gap: 10px; 
            margin-top: 20px;
        }
        input, select, button { 
            padding: 10px; 
            background: #0f172a; 
            border: 1px solid #334155; 
            color: #e2e8f0; 
            border-radius: 4px;
        }
        button { 
            background: #6366f1; 
            border: none; 
            cursor: pointer; 
            font-weight: bold;
            transition: opacity 0.3s;
        }
        button:hover { opacity: 0.9; }
        .visualization { 
            height: 400px; 
            background: #0f0f1a; 
            border: 1px solid #2d2d4d; 
            border-radius: 8px; 
            margin: 20px 0;
            position: relative;
            overflow: hidden;
        }
        .star-vis { 
            position: absolute; 
            border-radius: 50%; 
            transform: translate(-50%, -50%);
            transition: all 0.5s;
        }
        footer { 
            text-align: center; 
            padding: 30px; 
            border-top: 1px solid #1e293b; 
            margin-top: 40px; 
            color: #64748b;
            font-size: 0.9em;
        }
        .status { 
            padding: 10px; 
            background: #0f172a; 
            border-radius: 4px; 
            margin: 10px 0;
            border-left: 4px solid #6366f1;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <h1>Fleet Constellation</h1>
            <div class="subtitle">Vessel Relationship Mapping & Star Network Visualization</div>
        </header>
        
        <div class="grid">
            <div class="card">
                <h3>Constellation Overview</h3>
                <div id="constellationData">Loading...</div>
            </div>
            <div class="card">
                <h3>Active Stars</h3>
                <div id="starsData">Loading...</div>
            </div>
            <div class="card">
                <h3>Create Connection</h3>
                <div class="controls">
                    <select id="fromVessel">
                        <option value="">From Vessel</option>
                    </select>
                    <select id="toVessel">
                        <option value="">To Vessel</option>
                    </select>
                    <input type="number" id="strength" min="0.1" max="1" step="0.1" value="0.5" placeholder="Strength">
                    <button onclick="createConnection()">Connect</button>
                </div>
                <div class="status" id="connectionStatus"></div>
            </div>
        </div>
        
        <div class="visualization" id="starfield"></div>
        
        <footer class="fleet-footer">
            Fleet Constellation System • Real-time Vessel Relationship Mapping • Secure Network
        </footer>
    </div>
    
    <script>
        async function loadData() {
            try {
                const [constellationRes, starsRes] = await Promise.all([
                    fetch('/api/constellation'),
                    fetch('/api/stars')
                ]);
                
                const constellationData = await constellationRes.json();
                const starsData = await starsRes.json();
                
                updateDisplay(constellationData, starsData);
                updateVisualization(starsData);
                updateVesselSelects(starsData);
            } catch (error) {
                console.error('Error loading data:', error);
            }
        }
        
        function updateDisplay(constellationData, starsData) {
            // Update constellation display
            const constellationHTML = constellationData.constellations.map(c => \`
                <div class="status">
                    <strong>\${c.name}</strong><br>
                    Vessels: \${c.vesselCount} | Importance: \${c.totalImportance.toFixed(1)}<br>
                    <small>\${c.description}</small>
                </div>
            \`).join('');
            
            document.getElementById('constellationData').innerHTML = constellationHTML;
            
            // Update stars display
            const starsHTML = starsData.map(star => \`
                <div>
                    <span class="star" style="box-shadow: 0 0 \${star.luminosity}px #6366f1;"></span>
                    <strong>\${star.name}</strong> (Mag: \${star.magnitude.toFixed(1)})<br>
                    <small>Connections: \${star.connections.length} | \${star.constellation}</small>
                </div>
            \`).join('');
            
            document.getElementById('starsData').innerHTML = starsHTML;
        }
        
        function updateVisualization(starsData) {
            const container = document.getElementById('starfield');
            container.innerHTML = '';
            
            starsData.forEach(star => {
                const element = document.createElement('div');
                element.className = 'star-vis';
                element.style.width = \`\${star.luminosity}px\`;
                element.style.height = \`\${star.luminosity}px\`;
                element.style.left = \`\${50 + star.position.x / 2}%\`;
                element.style.top = \`\${50 + star.position.y / 2}%\`;
                element.style.background = \`radial-gradient(circle, #6366f1, #8b5cf6, #0a0a0f)\`;
                element.style.opacity = \`\${0.5 + star.magnitude / 20}\`;
                element.title = \`\${star.name}\\nMagnitude: \${star.magnitude.toFixed(1)}\`;
                
                container.appendChild(element);
            });
        }
        
        function updateVesselSelects(starsData) {
            const fromSelect = document.getElementById('fromVessel');
            const toSelect = document.getElementById('toVessel');
            
            fromSelect.innerHTML = '<option value="">From Vessel</option>';
            toSelect.innerHTML = '<option value="">To Vessel</option>';
            
            starsData.forEach(star => {
                const option1 = new Option(star.name, star.id);
                const option2 = new Option(star.name, star.id);
                fromSelect.add(option1);
                toSelect.add(option2);
            });
        }
        
        async function createConnection() {
            const from = document.getElementById('fromVessel').value;
            const to = document.getElementById('toVessel').value;
            const strength = parseFloat(document.getElementById('strength').value);
            
            if (!from || !to || !strength) {
                document.getElementById('connectionStatus').innerHTML = 'Please select vessels and strength';
                return;
            }
            
            const response = await fetch('/api/connect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ from, to, strength })
            });
            
            const result = await response.json();
            
            if (result.success) {
                document.getElementById('connectionStatus').innerHTML = 
                    \`Connected \${from} to \${to} with strength \${strength}\`;
                loadData(); // Refresh data
            } else {
                document.getElementById('connectionStatus').innerHTML = 'Connection failed';
            }
        }
        
        // Initial load
        loadData();
        // Refresh every 30 seconds
        setInterval(loadData, 30000);
    </script>
</body>
</html>
    `;
    
    return new Response(html, {
      headers: {
        "Content-Type": "text/html;charset=UTF-8",
        ...corsHeaders
      }
    });
  }

  // 404 for unknown routes
  return new Response(JSON.stringify({ error: "Not found" }), {
    status: 404,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders
    }
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    return handleRequest(request);
  }
};
