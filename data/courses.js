/**
 * Course catalogue for Trinkets Institute of Technology.
 *
 * Every base course has:
 *  - id, name, category ('pg-diploma' | 'software' | 'design-drafting')
 *  - slug        : the course's own URL  (/courses/<slug>/)
 *  - prefixes    : URL prefixes used by its city pages (/courses/<prefix>-in-<city>/)
 *  - image       : path under /wp-content/uploads (same paths as the original site)
 *  - duration, modules, software, eligibility, careers
 *
 * City pages are listed in LOCATIONS below with exactly the slugs the original
 * sitemap uses, so every old URL keeps working.
 */

const U = (p) => `/wp-content/uploads/${p}`;

const CATEGORIES = {
  'pg-diploma': {
    id: 'pg-diploma',
    name: 'PG Diploma Courses',
    short: 'PG Diploma',
    slug: 'pg-diploma-courses',
    page: '/our-courses/pg-diploma-courses/',
    anchor: 'pg-diploma-course',
    icon: U('2025/05/engineering.1.png'),
    blurb: 'Job-oriented post-graduate diploma programmes in core engineering disciplines for the oil & gas, petrochemical, power and construction industries.',
  },
  software: {
    id: 'software',
    name: 'Software Courses',
    short: 'Software',
    slug: 'software-courses',
    page: '/our-courses/software-courses/',
    anchor: 'software-courses',
    icon: U('2025/05/software-1.png'),
    blurb: 'Hands-on training on the industry-standard design, analysis and project-management software used by leading EPC companies.',
  },
  'design-drafting': {
    id: 'design-drafting',
    name: 'Design and Drafting',
    short: 'Design & Drafting',
    slug: 'design-and-drafting',
    page: '/our-courses/design-and-drafting-courses/',
    anchor: 'designing-and-drafting-courses',
    icon: U('2025/05/sketch-1.png'),
    blurb: 'Practical designing and drafting programmes that make you production-ready for engineering design offices.',
  },
};

const ENGG_ELIGIBILITY = [
  'Fresh or experienced Mechanical Engineers (Degree / Diploma)',
  'Fresh or experienced Chemical Engineers (Degree / Diploma)',
  'Fresh or experienced Production Engineers (Degree / Diploma)',
];

const BASE_COURSES = [
  // ───────────── PG DIPLOMA ─────────────
  {
    id: 'piping-engineering', name: 'Piping Engineering', category: 'pg-diploma',
    slug: 'piping-engineering-course-in-mumbai', prefixes: ['piping-engineering-course'],
    image: U('2024/01/piping-course-590x430.jpg'), duration: '3 – 6 Months', featured: true,
    summary: 'Planning, design and development of piping systems and plant layouts for oil & gas, chemical and petrochemical industries.',
    overview: 'The Piping Engineering course trains you in the planning, design and development of piping systems and plant layouts for the oil & gas, chemical and petrochemical industries. You learn to optimise layouts, place equipment safely and design in line with international codes – the skills global engineering companies look for in a piping engineer.',
    scope: ['Industrial piping design for chemical, petrochemical and hydrocarbon facilities', 'Equipment placement and piping network planning', 'Designs that follow global safety codes', 'Reliable and secure plant performance', 'Strong career prospects across global industries'],
    workflow: [
      ['Process Understanding', 'Study P&IDs and process flow diagrams to understand what the plant has to do.'],
      ['Layout & Design', 'Develop 2D / 3D piping layouts that balance space, access and safety.'],
      ['Stress Analysis', 'Check pipe stresses under thermal and mechanical loads.'],
      ['Documentation & QA', 'Produce isometrics and BOMs and verify code compliance.'],
    ],
    modules: ['Introduction', 'Piping Fundamentals', 'ASME Codes and Standards', 'Pipe Types, Joints, Welds & End Connections', 'Fittings', 'Special Fittings', 'Flange Types', 'Flange Facing Types', 'Valves', 'Branch Connections', 'Static & Rotary Equipment', 'Process Study', 'Terms, Drawings & Layout', 'Piping Isometrics', 'Pipe Supports', 'Materials'],
    software: ['SP3D', 'E3D', 'CAESAR II', 'AutoPlant 3D', 'AutoCAD'],
    eligibility: ENGG_ELIGIBILITY,
    careers: ['Piping Design Engineer', 'Piping Stress Engineer', 'Project Engineer', 'Layout Engineer'],
  },
  {
    id: 'advance-pipe-stress-engineering', name: 'Advance Pipe Stress Engineering', category: 'pg-diploma',
    slug: 'advance-pipe-stress-engineering', prefixes: ['advance-pipe-stress-engineering-course'],
    image: U('2025/05/Caesar-590x422.webp'), duration: '3 Months', featured: false,
    summary: 'Static and dynamic stress analysis of piping systems with CAESAR II as per ASME B31 codes.',
    overview: 'Advance Pipe Stress Engineering prepares engineers to analyse piping systems for sustained, thermal, occasional and dynamic loads. You learn to model systems in CAESAR II, interpret results, qualify nozzles and design supports in line with ASME B31.1 / B31.3 and equipment standards.',
    modules: ['Fundamentals of Pipe Stress', 'ASME B31.1 & B31.3 Code Requirements', 'Sustained, Thermal & Occasional Loads', 'Flexibility Analysis & Expansion Loops', 'CAESAR II Modelling', 'Restraints, Supports & Spring Hangers', 'Nozzle Load Qualification (API 610 / 617 / NEMA SM23)', 'Flange Leakage Checks', 'Wind & Seismic Analysis', 'Dynamic Analysis – Modal & Harmonic', 'Expansion Joints', 'Stress Reports & Documentation'],
    software: ['CAESAR II', 'PV Elite', 'AutoCAD'],
    eligibility: ENGG_ELIGIBILITY,
    careers: ['Pipe Stress Engineer', 'Piping Engineer', 'Support Design Engineer', 'Mechanical Engineer – EPC'],
  },
  {
    id: 'process-equipment-design', name: 'Process Equipment Design', category: 'pg-diploma',
    slug: 'process-equipment-design', prefixes: ['process-equipment-design-course'],
    image: U('2025/05/AdobeStock_280584951-590x430.jpeg'), duration: '3 Months', featured: true,
    summary: 'Mechanical design of pressure vessels, heat exchangers and storage tanks to ASME, TEMA and API codes.',
    overview: 'Process Equipment Design covers the mechanical design of static equipment – pressure vessels, columns, heat exchangers and storage tanks – using ASME Section VIII, TEMA and API 650. The programme combines hand calculations with PV Elite so you can design, check and document equipment the way EPC companies do.',
    modules: ['Introduction to Static Equipment', 'Materials of Construction', 'ASME Section VIII Div. 1', 'Shell & Head Design', 'Nozzle Reinforcement', 'Flange Design', 'Supports – Saddles, Skirts, Legs', 'Wind & Seismic Loads', 'Heat Exchanger Design (TEMA)', 'Storage Tank Design (API 650)', 'PV Elite Modelling', 'Fabrication Drawings & Datasheets'],
    software: ['PV Elite', 'AutoCAD', 'HTRI'],
    eligibility: ENGG_ELIGIBILITY,
    careers: ['Static Equipment Engineer', 'Pressure Vessel Design Engineer', 'Mechanical Design Engineer', 'Inspection Engineer'],
  },
  {
    id: 'instrumentation-control', name: 'Instrumentation & Control', category: 'pg-diploma',
    slug: 'instrumentation-control-course-in-mumbai', prefixes: ['instrumentation-control-course', 'instrumentation-control-design-course', 'instrumentation-course'],
    image: U('2025/05/Instrumentation-Control-590x430.webp'), duration: '3 – 4 Months', featured: true,
    summary: 'Design engineering of field instruments, control systems and instrument documentation for process plants.',
    overview: 'The Instrumentation & Control programme teaches the design engineering of measurement and control systems for process plants. From P&IDs and instrument datasheets to hook-ups, loop drawings, cable schedules and control-system architecture, you learn the complete instrumentation deliverable set used on EPC projects.',
    modules: ['Basics of Instrumentation', 'Process & P&ID Study', 'Pressure, Flow, Level & Temperature Measurement', 'Control Valves & Sizing', 'Instrument Datasheets & Specifications', 'Instrument Index & Hook-up Drawings', 'Loop & Wiring Diagrams', 'Cable Schedules & Cable Tray Layout', 'DCS, PLC & SCADA Architecture', 'Safety Instrumented Systems', 'Hazardous Area Classification', 'Instrument Layouts & Location Plans'],
    software: ['SPI (SmartPlant Instrumentation)', 'AutoCAD', 'SP3D Instrumentation'],
    eligibility: ['Instrumentation Engineers (Degree / Diploma)', 'Electronics & Telecommunication Engineers', 'Electrical Engineers'],
    careers: ['Instrumentation Design Engineer', 'Control Systems Engineer', 'SPI Administrator / Engineer', 'Commissioning Engineer'],
  },
  {
    id: 'electrical-design-engineering', name: 'Electrical Design Engineering', category: 'pg-diploma',
    slug: 'electrical-design-engineering', prefixes: ['electrical-design-engineering-course'],
    altSlugs: ['electrical-design-engineering-course-in-mumbai'],
    image: U('2025/05/tit-india-software-course-sp3d-structure-590x430.png'), duration: '3 – 4 Months', featured: false,
    summary: 'Power system design, equipment sizing, lighting and earthing design for industrial and commercial projects.',
    overview: 'Electrical Design Engineering covers the design of power distribution for industrial plants and buildings – load calculations, equipment and cable sizing, protection, lighting, earthing and lightning protection – together with the drawings and documents electrical engineers deliver on real projects.',
    modules: ['Electrical Design Basics & Standards', 'Load List & Load Calculations', 'Single Line Diagrams', 'Transformer & DG Sizing', 'Cable Sizing & Cable Schedules', 'Switchgear & MCC Selection', 'Protection & Relay Coordination', 'Lighting Design', 'Earthing & Lightning Protection', 'Hazardous Area Classification', 'Cable Tray & Layout Drawings', 'ETAP Studies – Load Flow & Short Circuit'],
    software: ['ETAP', 'Dialux', 'AutoCAD Electrical', 'SP3D Electrical'],
    eligibility: ['Electrical Engineers (Degree / Diploma)', 'Electrical & Electronics Engineers'],
    careers: ['Electrical Design Engineer', 'Electrical Project Engineer', 'Power Systems Engineer', 'Lighting Design Engineer'],
  },
  {
    id: 'structural-engineering', name: 'Structural Engineering', category: 'pg-diploma',
    slug: 'structural-engineering', prefixes: ['structural-engineering-course'],
    image: U('2025/05/Structural-Engg-590x430.jpg'), duration: '3 – 4 Months', featured: true,
    summary: 'Analysis and design of steel and RCC structures for industrial and commercial projects.',
    overview: 'The Structural Engineering programme trains civil engineers to analyse and design steel and RCC structures – pipe racks, equipment structures, industrial sheds, buildings and foundations – using Indian and international codes with STAAD Pro, ETABS and Tekla.',
    modules: ['Structural Analysis Fundamentals', 'Loads & Load Combinations', 'Design of Steel Structures (IS 800 / AISC)', 'Design of RCC Structures (IS 456)', 'Pipe Rack & Equipment Structure Design', 'Industrial Shed Design', 'Foundation Design', 'Connection Design', 'Seismic & Wind Analysis', 'STAAD Pro Modelling', 'ETABS for Buildings', 'Structural Drawings & Detailing'],
    software: ['STAAD Pro', 'ETABS', 'Tekla', 'SP3D Structural', 'Revit Structure'],
    eligibility: ['Civil Engineers (Degree / Diploma)', 'Structural Engineers'],
    careers: ['Structural Design Engineer', 'Civil & Structural Engineer', 'Structural Detailer', 'Site Engineer'],
  },
  {
    id: 'mep-engineering', name: 'MEP Engineering', category: 'pg-diploma',
    slug: 'mep-engineering', prefixes: ['mep-engineering-course'],
    image: U('2025/05/mep-engineering-course-590x430.jpg'), duration: '3 – 4 Months', featured: true,
    summary: 'Mechanical, Electrical and Plumbing design for commercial, residential and industrial buildings.',
    overview: 'MEP Engineering covers the Mechanical (HVAC), Electrical, Plumbing and Fire-fighting services of buildings. You learn design calculations, equipment selection, layouts and coordination – the skill set in demand with consultants and contractors in India and the Gulf.',
    modules: ['Introduction to MEP Services', 'HVAC – Heat Load Calculation', 'HVAC – Duct & Pipe Design', 'HVAC Equipment Selection', 'Electrical – Load Calculation & SLD', 'Electrical – Lighting & Power Layouts', 'Plumbing – Water Supply Design', 'Plumbing – Drainage Design', 'Fire Fighting – Sprinkler & Hydrant Systems', 'Fire Alarm Systems', 'MEP Coordination & Clash Detection', 'Revit MEP & AutoCAD Drawings'],
    software: ['AutoCAD', 'Revit MEP', 'Dialux', 'HAP'],
    eligibility: ['Mechanical Engineers (Degree / Diploma)', 'Electrical Engineers (Degree / Diploma)', 'Civil Engineers (Degree / Diploma)'],
    careers: ['MEP Design Engineer', 'HVAC Engineer', 'Plumbing & Fire-fighting Engineer', 'MEP Site / Project Engineer'],
  },
  {
    id: 'process-engineering', name: 'Process Engineering', category: 'pg-diploma',
    slug: 'process-engineering', prefixes: ['process-engineering-course'],
    image: U('2025/05/AdobeStock_280584951-590x430.jpeg'), duration: '3 – 4 Months', featured: false,
    summary: 'Process design, simulation and documentation for chemical, petrochemical and refinery plants.',
    overview: 'Process Engineering covers the design side of chemical and hydrocarbon plants – PFDs, P&IDs, heat & material balances, line and equipment sizing, relief systems and process simulation – giving chemical engineers the deliverables-based skills used in design consultancies.',
    modules: ['Role of a Process Engineer', 'PFD & P&ID Development', 'Heat & Material Balance', 'Line Sizing & Hydraulics', 'Pump & Compressor Sizing', 'Heat Exchanger Sizing', 'Vessel & Separator Sizing', 'Control Valve Sizing', 'Pressure Relief & Flare Systems', 'Process Datasheets', 'HAZOP & Process Safety', 'Process Simulation with Aspen HYSYS'],
    software: ['Aspen HYSYS', 'HTRI', 'MATLAB'],
    eligibility: ['Chemical Engineers (Degree / Diploma)', 'Petrochemical Engineers', 'Polymer Engineers'],
    careers: ['Process Design Engineer', 'Process Engineer – Operations', 'Simulation Engineer', 'Process Safety Engineer'],
  },
  {
    id: 'hvac-engineering', name: 'HVAC Engineering', category: 'pg-diploma',
    slug: 'hvac-engineering', prefixes: ['hvac-engineering-course'],
    image: U('2025/05/hvac-engineering-courses-590x430.jpg'), duration: '3 Months', featured: true,
    summary: 'Heating, ventilation and air-conditioning design for commercial, industrial and clean-room projects.',
    overview: 'HVAC Engineering covers the design of air-conditioning and ventilation systems – heat load calculation, psychrometry, duct and chilled-water pipe design, equipment selection and drawings – for commercial buildings, industrial plants and clean rooms.',
    modules: ['Fundamentals of Refrigeration & Air Conditioning', 'Psychrometry', 'Heat Load Calculation (Manual & HAP)', 'Air Distribution & Duct Design', 'Chilled Water Pipe Design', 'Pump & Cooling Tower Selection', 'AHU, FCU & Chiller Selection', 'VRF Systems', 'Ventilation & Exhaust Systems', 'Clean Room & Pressurisation', 'HVAC Controls & BMS', 'HVAC Drawings & BOQ'],
    software: ['HAP', 'AutoCAD', 'Revit MEP', 'McQuay Duct Sizer'],
    eligibility: ['Mechanical Engineers (Degree / Diploma)', 'Refrigeration & Air Conditioning Diploma holders'],
    careers: ['HVAC Design Engineer', 'HVAC Site Engineer', 'MEP Engineer', 'Energy / BMS Engineer'],
  },
  {
    id: 'water-waste-treatment', name: 'Water & Waste Treatment', category: 'pg-diploma',
    slug: 'water-waste-treatment-course', prefixes: ['water-waste-treatment-course'],
    image: U('2025/05/AdobeStock_280584951-590x430.jpeg'), duration: '2 – 3 Months', featured: false,
    summary: 'Design of water treatment, sewage treatment and effluent treatment plants.',
    overview: 'The Water & Waste Treatment course covers the process and engineering design of water treatment plants (WTP), sewage treatment plants (STP) and effluent treatment plants (ETP), including unit sizing, hydraulics, equipment selection and regulatory norms.',
    modules: ['Water Quality Parameters', 'Water Treatment Processes', 'Clarifier, Filter & Softener Design', 'Membrane Systems – UF & RO', 'Sewage Characteristics', 'STP Design – ASP, SBR, MBBR', 'Industrial Effluent Treatment', 'Sludge Handling', 'Hydraulic Profile', 'Pumps & Blowers Selection', 'Pollution Control Norms', 'P&IDs, Layouts & BOQ'],
    software: ['AutoCAD', 'MS Excel design tools'],
    eligibility: ['Chemical Engineers', 'Civil / Environmental Engineers', 'Mechanical Engineers'],
    careers: ['Water Treatment Process Engineer', 'ETP / STP Design Engineer', 'Environmental Engineer', 'Plant Operations Engineer'],
  },

  // ───────────── SOFTWARE ─────────────
  sw('sp3d-piping', 'SP3D Piping', 'smart-plant-3d-sp3d', ['smart-plant-3d-sp3d-course', 'sp3d-piping-course'], '2025/05/sp3d-course-590x430.jpg', true,
    '3D piping design and plant modelling with Hexagon Smart 3D (SP3D).',
    ['Introduction to SP3D & Plant Hierarchy', 'Workspace & Filters', 'Equipment Modelling', 'Piping Specifications', 'Routing Pipes', 'Inserting Components & Valves', 'Pipe Supports', 'Sloped Piping', 'Interference Checking', 'Isometric Extraction', 'Orthographic Drawings', 'Reports & MTO'], ['Piping Designer', 'SP3D Piping Modeller', 'Piping Design Engineer']),
  sw('sp3d-structural', 'SP3D Structural', 'sp3d-structural', ['sp3d-structural-course'], '2025/05/tit-india-software-course-sp3d-structure-590x430.png', true,
    'Structural modelling of plant structures, pipe racks and platforms in Smart 3D.',
    ['SP3D Interface & Hierarchy', 'Grid Systems', 'Members – Columns, Beams & Braces', 'Slabs & Walls', 'Openings', 'Footings & Foundations', 'Ladders, Stairs & Handrails', 'Equipment Foundations', 'Frame Connections', 'Structural Drawings', 'Reports'], ['Structural Designer', 'SP3D Structural Modeller']),
  sw('sp3d-electrical', 'SP3D Electrical', 'sp3d-electrical', ['sp3d-electrical-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Cable tray routing, conduit and electrical equipment modelling in Smart 3D.',
    ['SP3D Electrical Overview', 'Electrical Equipment Placement', 'Cable Tray Specifications', 'Cable Tray Routing', 'Conduit Routing', 'Cableway & Cable Routing', 'Electrical Supports', 'Lighting Fixtures', 'Interference Checks', 'Electrical Layout Drawings', 'Reports'], ['Electrical Designer', 'SP3D Electrical Modeller']),
  sw('sp3d-instrumentation', 'SP3D Instrumentation', 'sp3d-instrumentation', ['sp3d-instrumentation-course'], '2025/05/spi-course-590x430.jpg', false,
    'Modelling of instruments, junction boxes and instrument cable trays in Smart 3D.',
    ['Instrumentation in 3D Models', 'Inline & Offline Instruments', 'Junction Boxes & Panels', 'Instrument Cable Trays', 'Instrument Supports', 'Tagging & Properties', 'Instrument Location Drawings', 'Reports'], ['Instrument Designer', 'SP3D Instrumentation Modeller']),
  sw('e3d-piping', 'E3D Piping', 'e3d-piping', ['e3d-piping-course'], '2025/05/sp3d-course-590x430.jpg', false,
    '3D piping design with AVEVA E3D Design.',
    ['AVEVA E3D Interface', 'Database Hierarchy', 'Equipment Modelling', 'Pipe Specifications', 'Pipe Routing', 'Components & Valves', 'Pipe Supports', 'Clash Checking', 'Isometric Generation (Isodraft)', 'General Arrangement Drawings', 'MTO & Reports'], ['E3D Piping Designer', 'Piping Design Engineer']),
  sw('e3d-structural', 'E3D Structural', 'e3d-structural', ['e3d-structural-course'], '2025/05/tit-india-software-course-sp3d-structure-590x430.png', false,
    'Structural steel and concrete modelling in AVEVA E3D.',
    ['E3D Structural Interface', 'Grids & Elevations', 'Sections – Columns & Beams', 'Bracing', 'Panels & Floors', 'Stairs, Ladders & Handrails', 'Joints & Fittings', 'Structural Drawings', 'Reports'], ['E3D Structural Designer']),
  sw('e3d-electrical', 'E3D Electrical', 'e3d-electrical', ['e3d-electrical-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Cable tray and electrical equipment modelling in AVEVA E3D.',
    ['E3D Electrical Interface', 'Equipment Modelling', 'Cable Tray Routing', 'Supports', 'Cable Routing', 'Lighting Layouts', 'Drawings & Reports'], ['E3D Electrical Designer']),
  sw('e3d-instrumentation', 'E3D Instrumentation', 'e3d-instrumentation', ['e3d-instrumentation-course'], '2025/05/spi-course-590x430.jpg', false,
    'Instrument and instrument-tray modelling in AVEVA E3D.',
    ['E3D Instrumentation Interface', 'Instrument Placement', 'Junction Boxes', 'Instrument Tray Routing', 'Supports', 'Instrument Location Plans', 'Reports'], ['E3D Instrument Designer']),
  sw('spi', 'SPI (SmartPlant Instrumentation)', 'spi-smartplant-instrumentation', ['spi-course'], '2025/05/spi-course-590x430.jpg', true,
    'Instrument engineering database, datasheets, wiring and loop diagrams with SPI (INtools).',
    ['SPI Overview & Domain Setup', 'Instrument Index Module', 'Process Data Module', 'Specifications / Datasheets', 'Calculation Module', 'Wiring Module', 'Loop Drawings', 'Hook-ups', 'Browsers & Reports', 'Administration Basics'], ['SPI Engineer', 'Instrumentation Design Engineer', 'SPI Administrator']),
  sw('caesar-ii', 'CAESAR II', 'ceaser-ii', ['caesar-ii-course'], '2025/05/Caesar-590x422.webp', true,
    'Pipe stress analysis with CAESAR II to ASME B31 codes.',
    ['Pipe Stress Fundamentals', 'CAESAR II Interface', 'Piping Input', 'Restraints & Boundary Conditions', 'Load Cases', 'Static Analysis', 'Code Compliance Reports', 'Nozzle Loads', 'Spring Hanger Design', 'Flange Leakage', 'Wind & Seismic Loads', 'Dynamic Analysis Introduction'], ['Pipe Stress Engineer', 'Piping Engineer']),
  sw('staad-pro', 'STAAD Pro', 'staad-pro', ['staad-pro-course'], '2025/05/Staad-Pro-590x430.png', true,
    'Structural analysis and design of steel and concrete structures with STAAD.Pro.',
    ['STAAD Pro Interface', 'Geometry Modelling', 'Member Properties & Materials', 'Supports', 'Load Definition & Combinations', 'Wind & Seismic Loads', 'Analysis', 'Steel Design (IS 800 / AISC)', 'Concrete Design (IS 456)', 'Post-processing & Reports', 'Industrial Structure Project'], ['Structural Design Engineer', 'STAAD Pro Engineer']),
  sw('etap', 'E-TAP', 'e-tap', ['etap-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Power-system analysis with ETAP – load flow, short circuit, relay coordination and arc flash.',
    ['ETAP Interface & One-Line Diagram', 'Equipment Data Entry', 'Load Flow Analysis', 'Short-Circuit Analysis', 'Motor Starting Study', 'Cable Sizing', 'Relay Coordination', 'Arc Flash Analysis', 'Harmonic Analysis', 'Reports'], ['Power Systems Engineer', 'Electrical Design Engineer']),
  sw('pv-elite', 'PV ELite', 'pv-elite', ['pv-elite-course'], '2025/05/AdobeStock_280584951-590x430.jpeg', false,
    'Pressure-vessel and heat-exchanger design with PV Elite.',
    ['PV Elite Interface', 'Design Data & Codes', 'Shells & Heads', 'Nozzles & Reinforcement', 'Flanges', 'Saddles, Skirts & Legs', 'Wind & Seismic', 'Heat Exchanger Module', 'Reports & Datasheets'], ['Static Equipment Engineer', 'Pressure Vessel Designer']),
  sw('etabs', 'ETABS', 'etabs', ['etabs-course'], '2025/05/etabs-course-590x430.jpg', true,
    'Analysis and design of multi-storey buildings with ETABS.',
    ['ETABS Interface', 'Grids & Stories', 'Materials & Sections', 'Modelling Beams, Columns, Slabs & Walls', 'Load Patterns & Combinations', 'Seismic Analysis (IS 1893)', 'Wind Analysis (IS 875)', 'Response Spectrum Analysis', 'Concrete Frame Design', 'Shear Wall Design', 'Detailing & Reports'], ['Building Design Engineer', 'Structural Engineer']),
  sw('autoplant-3d', 'Autoplant 3D', 'autoplant-3d', ['autoplant-3d-course'], '2025/05/piping-design-and-drafting-course-590x430.jpg', false,
    'Plant design and piping modelling with AutoCAD Plant 3D.',
    ['Plant 3D Interface', 'Project Setup', 'P&ID Creation', 'Structure Modelling', 'Equipment Modelling', 'Pipe Routing', 'Spec Editor', 'Isometrics', 'Orthographic Drawings', 'Reports'], ['Plant Designer', 'Piping Designer']),
  sw('dialux', 'Dialux', 'dialux', ['dialux-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Indoor and outdoor lighting design and calculation with DIALux.',
    ['Lighting Fundamentals', 'DIALux Interface', 'Room & Building Modelling', 'Luminaire Selection & Plug-ins', 'Indoor Lighting Calculation', 'Outdoor & Street Lighting', 'Emergency Lighting', 'Energy Evaluation', 'Reports'], ['Lighting Design Engineer', 'Electrical Design Engineer']),
  sw('primavera', 'Primavera', 'primavera', ['primavera-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Project planning, scheduling and control with Oracle Primavera P6.',
    ['Project Management Basics', 'P6 Interface & EPS', 'WBS Creation', 'Activities & Relationships', 'Calendars', 'Scheduling & Critical Path', 'Resources & Costs', 'Baselines', 'Progress Updating', 'Earned Value', 'Reports & Layouts'], ['Project Planner', 'Planning Engineer', 'Project Controls Engineer']),
  sw('revit-structure', 'Revit Structure', 'revit-structure', ['revit-structure-course'], '2025/05/Structural-Engg-590x430.jpg', false,
    'BIM-based structural modelling and documentation with Autodesk Revit.',
    ['BIM & Revit Concepts', 'Levels & Grids', 'Columns, Beams & Bracing', 'Foundations', 'Floors & Walls', 'Families', 'Rebar Modelling', 'Analytical Model', 'Sheets & Schedules', 'Collaboration'], ['BIM Modeller', 'Structural BIM Engineer']),
  sw('aspen-hysis', 'Aspen HYSIS', 'aspen-hysis', ['aspen-hysys-course'], '2025/05/AdobeStock_280584951-590x430.jpeg', false,
    'Steady-state process simulation with Aspen HYSYS.',
    ['Simulation Basics', 'Components & Fluid Packages', 'Streams & Unit Operations', 'Separators & Heat Exchangers', 'Pumps & Compressors', 'Distillation Columns', 'Reactors', 'Recycle & Adjust', 'Case Studies & Optimisation', 'Reports'], ['Process Simulation Engineer', 'Process Engineer']),
  sw('htri', 'HTRI', 'htri', ['htri-course'], '2025/05/AdobeStock_280584951-590x430.jpeg', false,
    'Thermal design and rating of heat exchangers with HTRI Xchanger Suite.',
    ['Heat Transfer Fundamentals', 'TEMA Types', 'Xist – Shell & Tube Design', 'Rating & Simulation', 'Vibration Analysis', 'Air Coolers (Xace)', 'Plate Exchangers', 'Reports & Datasheets'], ['Thermal Design Engineer', 'Process Engineer']),
  sw('solid-works', 'Solid Works', 'solid-works', ['solidworks-course'], '2025/05/piping-design-and-drafting-course-590x430.jpg', false,
    '3D mechanical part, assembly and drawing creation with SolidWorks.',
    ['Sketching', 'Part Modelling Features', 'Sheet Metal', 'Surfacing', 'Assemblies & Mates', 'Weldments', 'Drawings & Annotations', 'Simulation Basics', 'Rendering'], ['Mechanical Design Engineer', 'CAD Designer']),
  sw('matlab', 'MATLAB', 'matlab', ['matlab-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Programming, numerical computing and engineering analysis with MATLAB.',
    ['MATLAB Environment', 'Variables, Arrays & Matrices', 'Scripts & Functions', 'Control Flow', 'Plotting & Visualisation', 'Numerical Methods', 'Data Import & Analysis', 'Simulink Basics', 'Engineering Applications'], ['Analysis Engineer', 'Research Engineer']),
  sw('cadworx', 'Cadworx', 'cadworx', ['cadworx-course'], '2025/05/piping-design-and-drafting-course-590x430.jpg', false,
    '3D plant design and piping with CADWorx Plant.',
    ['CADWorx Interface', 'Project & Spec Setup', 'Equipment', 'Piping Routing', 'Steel', 'Isometrics (Isogen)', 'Bill of Materials', 'Drawings'], ['Piping Designer', 'Plant Designer']),
  sw('autocad-piping', 'Autocad Piping', 'autocad-piping', ['autocad-piping-course'], '2025/05/piping-design-and-drafting-course-590x430.jpg', false,
    'Piping drafting – GA drawings, isometrics and layouts in AutoCAD.',
    ['AutoCAD Basics', 'Piping Symbols', 'P&ID Drafting', 'Plot Plans & Equipment Layouts', 'Piping GA Drawings', 'Isometric Drawings', 'Support Drawings', 'BOM'], ['Piping Draughtsman', 'Piping Designer']),
  sw('autocad-civil', 'Autocad Civil', 'autocad-civil', ['autocad-civil-course'], '2025/05/Structural-Engg-590x430.jpg', false,
    'Civil drafting and Civil 3D for site, road and survey work.',
    ['AutoCAD Basics', 'Building Plans, Sections & Elevations', 'Civil 3D Interface', 'Points & Surfaces', 'Alignments & Profiles', 'Corridors', 'Grading', 'Quantity Take-off'], ['Civil Draughtsman', 'Civil CAD Engineer']),
  sw('autodesk-3d-max', 'Autodesk 3d Max', 'autodesk-3d-max', ['autodesk-3d-max-course'], '2025/05/MEP-logo-590x430.jpg', false,
    '3D modelling, materials, lighting and rendering with 3ds Max.',
    ['Interface & Navigation', 'Modelling Techniques', 'Modifiers', 'Materials & Textures', 'Lighting', 'Cameras', 'Rendering', 'Animation Basics'], ['3D Visualiser', 'Architectural Visualiser']),
  sw('autocad-electrical', 'Autocad Electrical', 'autocad-electrical', ['autocad-electrical-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Electrical schematics, panel layouts and reports with AutoCAD Electrical.',
    ['Project Setup', 'Schematic Wiring', 'Components & Symbols', 'PLC I/O Drawings', 'Panel Layouts', 'Terminal Strips', 'Wire Numbering', 'Reports'], ['Electrical Draughtsman', 'Control Panel Designer']),
  sw('autoplant-3d-electrical', 'AutoPlant 3D Electrical', 'autoplant-3d-electrical', ['autoplant-3d-electrical-course'], '2025/05/sp3d-course-590x430.jpg', false,
    'Electrical cable tray and equipment modelling in a 3D plant environment.',
    ['Interface', 'Equipment Placement', 'Cable Tray Routing', 'Conduits', 'Supports', 'Drawings', 'Reports'], ['Electrical Designer']),
  sw('sketch-up', 'Sketch Up', 'sketch-up', ['sketchup-course'], '2025/05/MEP-logo-590x430.jpg', false,
    'Fast 3D modelling for architecture and interiors with SketchUp.',
    ['Interface & Tools', 'Drawing & Push/Pull', 'Groups & Components', 'Materials', 'Scenes', 'Extensions', 'Layout Documents', 'Rendering Basics'], ['3D Designer', 'Interior Designer']),
  sw('autocad', 'AutoCAD', 'autocad', ['autocad-course'], '2025/05/piping-design-and-drafting-course-590x430.jpg', false,
    '2D drafting and 3D basics with AutoCAD for every engineering discipline.',
    ['Interface & Settings', 'Draw Commands', 'Modify Commands', 'Layers & Properties', 'Blocks & Attributes', 'Dimensions & Text', 'Layouts & Plotting', 'Isometric Drawing', '3D Basics'], ['Draughtsman', 'CAD Technician']),
  sw('tekla', 'Tekla', 'tekla', ['tekla-course'], '2025/05/Structural-Engg-590x430.jpg', false,
    'Structural steel and concrete detailing with Tekla Structures.',
    ['Tekla Interface', 'Grids & Views', 'Steel Members', 'Connections & Components', 'Concrete & Rebar', 'Numbering', 'GA & Fabrication Drawings', 'Reports & NC Files'], ['Steel Detailer', 'Tekla Modeller']),
  sw('microstation', 'Microstation', 'microstation', ['microstation-course'], '2025/05/piping-design-and-drafting-course-590x430.jpg', false,
    '2D / 3D drafting and design with Bentley MicroStation.',
    ['Interface & Workspace', 'Drawing Tools', 'Manipulation Tools', 'Levels', 'Cells', 'References', 'Annotation', 'Printing', '3D Basics'], ['CAD Designer', 'Draughtsman']),

  // ───────────── DESIGN & DRAFTING ─────────────
  {
    id: 'piping-designing-drafting', name: 'Piping Designing & Drafting', category: 'design-drafting',
    slug: 'piping-designing-drafting', prefixes: ['piping-designing-drafting-course'],
    image: U('2025/05/piping-design-and-drafting-course-590x430.jpg'), duration: '3 Months', featured: true,
    summary: 'Piping design concepts and drafting of P&IDs, layouts, GA drawings and isometrics.',
    overview: 'Piping Designing & Drafting is a practical programme for ITI, diploma and degree holders who want to work as piping designers. It covers piping components, plant layout and the full set of piping drawings, together with AutoCAD and 3D modelling software.',
    modules: ['Introduction to Piping', 'Piping Components', 'Piping Symbols & P&ID Reading', 'Plot Plan & Equipment Layout', 'Piping GA Drawings', 'Piping Isometrics', 'Pipe Supports', 'Bill of Materials', 'AutoCAD for Piping', '3D Modelling Introduction'],
    software: ['AutoCAD', 'AutoPlant 3D', 'SP3D / E3D (introduction)'],
    eligibility: ['ITI / Diploma / Degree in Mechanical Engineering', 'Draughtsmen looking to upgrade', 'SSC / HSC with technical aptitude'],
    careers: ['Piping Designer', 'Piping Draughtsman', '3D Modeller'],
  },
  {
    id: 'hvac-drafting', name: 'HVAC Designing & Drafting', category: 'design-drafting',
    slug: 'hvac-drafting', prefixes: ['hvac-drafting-course'],
    image: U('2025/05/HVAC-590x430.jpg'), duration: '2 – 3 Months', featured: true,
    summary: 'HVAC duct and pipe layouts, sections and shop drawings.',
    overview: 'HVAC Designing & Drafting trains you to produce duct and chilled-water layouts, sections, details and shop drawings for HVAC projects, along with the basic design concepts behind them.',
    modules: ['HVAC Basics', 'HVAC Symbols & Legends', 'Duct Layouts', 'Chilled Water Pipe Layouts', 'Sections & Details', 'Equipment Room Layouts', 'Shop Drawings', 'Coordination Drawings', 'AutoCAD & Revit for HVAC'],
    software: ['AutoCAD', 'Revit MEP'],
    eligibility: ['ITI / Diploma / Degree holders', 'Draughtsmen'],
    careers: ['HVAC Draughtsman', 'HVAC Designer', 'Shop Drawing Engineer'],
  },
  {
    id: 'mep-drafting', name: 'MEP Designing & Drafting', category: 'design-drafting',
    slug: 'mep-drafting', prefixes: ['mep-drafting-course'],
    image: U('2025/05/MEP-logo-590x430.jpg'), duration: '3 Months', featured: true,
    summary: 'Drafting and coordination of HVAC, electrical, plumbing and fire-fighting drawings.',
    overview: 'MEP Designing & Drafting covers the drawings for all building services – HVAC, electrical, plumbing and fire-fighting – along with coordination drawings and BIM basics used on commercial and residential projects.',
    modules: ['MEP Overview', 'HVAC Drafting', 'Electrical Layouts', 'Plumbing & Drainage Layouts', 'Fire-fighting Layouts', 'Coordination & Clash Resolution', 'Shop Drawings', 'Revit MEP Basics', 'BOQ Preparation'],
    software: ['AutoCAD', 'Revit MEP'],
    eligibility: ['ITI / Diploma / Degree holders', 'Draughtsmen'],
    careers: ['MEP Draughtsman', 'MEP Designer', 'BIM Modeller'],
  },
];

function sw(id, name, slug, prefixes, img, featured, summary, modules, careers) {
  return {
    id, name, category: 'software', slug, prefixes, image: U(img), duration: '1 – 2 Months', featured,
    summary,
    overview: `The ${name} course gives you hands-on, project-based training on ${summary.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())}. Each session is taught by working industry professionals on live project data, so you finish the course able to use the software productively from your first day at work.`,
    modules, software: [name],
    eligibility: ['Engineering graduates & diploma holders', 'Working professionals upgrading their skills', 'Draughtsmen & designers'],
    careers,
  };
}

// Mumbai-specific pages of courses whose base slug is not a Mumbai page
const MUMBAI_EXTRA = {
  'advance-pipe-stress-engineering': 1, 'process-equipment-design': 1, 'electrical-design-engineering': 1,
  'structural-engineering': 1, 'mep-engineering': 1, 'process-engineering': 1, 'hvac-engineering': 1,
  'water-waste-treatment': 1,
};

/**
 * City pages, exactly as listed in the original lp_course sitemaps.
 * key = URL prefix, value = list of city slugs  (URL = /courses/<prefix>-in-<city>/)
 */
const LOCATIONS = {
  'piping-engineering-course': 'mumbai thane navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'advance-pipe-stress-engineering-course': 'mumbai thane navi-mumbai pune nashik kolhapur aurangabad nagpur ratnagiri surat rajkot ahmedabad vadodara baroda vapi valsad hyderabad chennai coimbatore bangalore kochi kerala vizag kolkata noida gurgaon delhi lucknow indore kota',
  'process-equipment-design-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'instrumentation-control-course': 'mumbai thane pune ahmedabad chennai coimbatore kolkata kerala bangalore hyderabad baroda',
  'instrumentation-control-design-course': 'navi-mumbai nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara valsad hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'instrumentation-course': 'surat',
  'electrical-design-engineering-course': 'mumbai thane navi-mumbai pune kolhapur aurangabad nagpur rajkot ahmedabad vadodara hyderabad bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'structural-engineering-course': 'mumbai thane navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'mep-engineering-course': 'mumbai thane navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida delhi lucknow indore kota',
  'process-engineering-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat ahmedabad vadodara baroda valsad hyderabad chennai bangalore kochi vizag noida gurgaon delhi kota',
  'hvac-engineering-course': 'mumbai thane navi-mumbai pune nashik kolhapur aurangabad surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'water-waste-treatment-course': 'mumbai',
  'smart-plant-3d-sp3d-course': 'mumbai',
  'sp3d-piping-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'sp3d-structural-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'sp3d-electrical-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'sp3d-instrumentation-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'e3d-piping-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'e3d-structural-course': 'mumbai',
  'e3d-electrical-course': 'mumbai',
  'e3d-instrumentation-course': 'mumbai',
  'spi-course': 'thane navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'caesar-ii-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'staad-pro-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'etap-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'pv-elite-course': 'mumbai navi-mumbai pune nashik kolhapur aurangabad nagpur surat rajkot ahmedabad vadodara hyderabad chennai bangalore kochi vizag noida gurgaon delhi lucknow indore kota',
  'etabs-course': 'mumbai', 'dialux-course': 'mumbai', 'primavera-course': 'mumbai', 'autoplant-3d-course': 'mumbai',
  'revit-structure-course': 'mumbai', 'aspen-hysys-course': 'mumbai', 'htri-course': 'mumbai', 'solidworks-course': 'mumbai',
  'matlab-course': 'mumbai', 'cadworx-course': 'mumbai', 'autocad-piping-course': 'mumbai', 'autocad-civil-course': 'mumbai',
  'autodesk-3d-max-course': 'mumbai', 'autocad-electrical-course': 'mumbai', 'autoplant-3d-electrical-course': 'mumbai',
  'sketchup-course': 'mumbai', 'autocad-course': 'mumbai', 'tekla-course': 'mumbai', 'microstation-course': 'mumbai',
  'piping-designing-drafting-course': 'mumbai', 'hvac-drafting-course': 'mumbai', 'mep-drafting-course': 'mumbai',
};

// Original slugs that don't follow the "<prefix>-in-<city>" pattern
const IRREGULAR = {
  'process-engineering-course-indore': ['process-engineering', 'indore'],
  'process-engineering-course-lucknow': ['process-engineering', 'lucknow'],
  'process-engineering-course-rajkot': ['process-engineering', 'rajkot'],
  'hvac-engineering-course-nagpur': ['hvac-engineering', 'nagpur'],
  'online-piping-engineering-course': ['piping-engineering', 'online'],
};

const CITY_NAMES = {
  mumbai: 'Mumbai', thane: 'Thane', 'navi-mumbai': 'Navi Mumbai', pune: 'Pune', nashik: 'Nashik', kolhapur: 'Kolhapur',
  aurangabad: 'Aurangabad', nagpur: 'Nagpur', ratnagiri: 'Ratnagiri', surat: 'Surat', rajkot: 'Rajkot', ahmedabad: 'Ahmedabad',
  vadodara: 'Vadodara', baroda: 'Baroda', vapi: 'Vapi', valsad: 'Valsad', hyderabad: 'Hyderabad', chennai: 'Chennai',
  coimbatore: 'Coimbatore', bangalore: 'Bangalore', kochi: 'Kochi', kerala: 'Kerala', vizag: 'Vizag', kolkata: 'Kolkata',
  noida: 'Noida', gurgaon: 'Gurgaon', delhi: 'Delhi', lucknow: 'Lucknow', indore: 'Indore', kota: 'Kota', online: 'Online',
};

// ─────────────────────────── build lookup tables ───────────────────────────
const byId = new Map(BASE_COURSES.map((c) => [c.id, c]));
const prefixToCourse = new Map();
BASE_COURSES.forEach((c) => c.prefixes.forEach((p) => prefixToCourse.set(p, c)));

/** All course pages: slug -> { course, city|null } */
const pages = new Map();

BASE_COURSES.forEach((c) => {
  pages.set(c.slug, { course: c, city: c.slug.endsWith('-in-mumbai') ? 'mumbai' : null, primary: true });
  (c.altSlugs || []).forEach((s) => pages.set(s, { course: c, city: 'mumbai' }));
});
Object.entries(LOCATIONS).forEach(([prefix, cities]) => {
  const course = prefixToCourse.get(prefix);
  if (!course) throw new Error(`Unknown course prefix ${prefix}`);
  cities.split(/\s+/).forEach((city) => {
    const slug = `${prefix}-in-${city}`;
    if (!pages.has(slug)) pages.set(slug, { course, city });
  });
});
Object.entries(IRREGULAR).forEach(([slug, [id, city]]) => pages.set(slug, { course: byId.get(id), city }));
Object.keys(MUMBAI_EXTRA).forEach((id) => {
  const c = byId.get(id);
  const slug = `${c.prefixes[0]}-in-mumbai`;
  if (!pages.has(slug)) pages.set(slug, { course: c, city: 'mumbai' });
});

function pageTitle(course, city) {
  if (!city) return course.name;
  if (city === 'online') return `Online ${course.name} Course`;
  return `${course.name} Course in ${CITY_NAMES[city] || city}`;
}

/** Courses in a category, in menu order */
function inCategory(catId) {
  return BASE_COURSES.filter((c) => c.category === catId);
}

/** Other city pages for the same course */
function cityPagesFor(course) {
  const out = [];
  for (const [slug, p] of pages) if (p.course === course && p.city) out.push({ slug, city: p.city, name: CITY_NAMES[p.city] || p.city });
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** Footer "Thane" quick links */
const THANE_LINKS = [
  ['piping-engineering-course-in-thane', 'Piping Engineering Course in Thane'],
  ['structural-engineering-course-in-thane', 'Structural Engineering Course in Thane'],
  ['electrical-design-engineering-course-in-thane', 'Electrical Design Engineering Course in Thane'],
  ['instrumentation-control-course-in-thane', 'Instrumentation & Control Course in Thane'],
  ['mep-engineering-course-in-thane', 'MEP Engineering Course in Thane'],
  ['hvac-engineering-course-in-thane', 'HVAC Engineering Course in Thane'],
  ['spi-course-in-thane', 'SPI Course in Thane'],
];

/** Options for the "Select a Course Category" dropdown in enquiry forms */
const ENQUIRY_OPTIONS = Object.values(CATEGORIES).map((cat) => ({
  group: cat.name,
  options: inCategory(cat.id).map((c) => c.name),
}));
const ENQUIRY_ALLOWED = new Set(ENQUIRY_OPTIONS.flatMap((g) => g.options).concat(['Corporate Training', 'Other']));

module.exports = {
  CATEGORIES, BASE_COURSES, CITY_NAMES, THANE_LINKS, ENQUIRY_OPTIONS, ENQUIRY_ALLOWED,
  pages, byId, inCategory, cityPagesFor, pageTitle,
};
