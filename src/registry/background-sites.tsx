import "@fontsource/instrument-serif";
import "@fontsource/instrument-serif/400-italic.css";
import { LiquidGlass } from "./liquid-glass";
import { SnowCatcher } from "./ui/fresh-snow";

// Made-up websites that show each background in use, one for each and no two alike. Only what goes on
// top: the preview puts them inside the background. Links and buttons are plain text, as they lead nowhere.

const serif = "font-['Instrument_Serif']";
// Frosted, so that text on it reads well over a busy background. Light or dark with the page.
const frost =
  "border border-[light-dark(rgb(255_255_255/0.7),rgb(255_255_255/0.14))] bg-[light-dark(rgb(255_255_255/0.66),rgb(10_10_16/0.6))] backdrop-blur-xl";
const solid = "bg-[light-dark(#10131c,#f2f4fa)] text-[light-dark(#fff,#10131c)]";

// Sea Train: a coastal railway. The board sits in the sky, so the train stays in view.
export function RailwaySite() {
  const trains = [
    ["17:42", "Cape Mori", "2"],
    ["18:05", "Salt Harbour", "1"],
    ["18:30", "Lantern Bay", "2"],
  ];
  return (
    <div className="mx-auto flex min-h-dvh max-w-6xl flex-col px-6 pt-7 pb-24 text-white">
      <header className="flex items-center justify-between font-mono text-sm">
        <span className="font-bold tracking-widest">COASTLINE RAIL</span>
        <span className="hidden gap-8 sm:flex">
          <span>Routes</span>
          <span>Passes</span>
          <span>Stations</span>
        </span>
      </header>
      <div className="mt-10 grid items-start gap-10 md:grid-cols-[1fr_24rem] md:gap-16">
        <div>
          <h1 className="font-mono text-4xl leading-tight font-bold text-shadow-lg sm:text-6xl">Take the slow train home</h1>
          <p className="mt-5 max-w-md text-lg font-medium text-shadow-md">Two hours, eleven stations, and the sea on your left the whole way.</p>
        </div>
        <div className="bg-[#141226]/85 p-5 font-mono text-sm">
          <p className="flex justify-between pb-3 text-[#ffc46b]">
            <span>Departures</span>
            <span>Platform</span>
          </p>
          {trains.map(([time, to, platform]) => (
            <p key={time} className="flex gap-5 border-t border-white/15 py-3">
              <span className="text-[#ffc46b]">{time}</span>
              <span className="flex-1">{to}</span>
              <span>{platform}</span>
            </p>
          ))}
          <p className="mt-3 bg-[#ffc46b] py-3 text-center font-bold text-[#141226]">Buy a ticket</p>
        </div>
      </div>
    </div>
  );
}

// Koi Pond: a tea house. One paper menu to the side leaves the water to the fish.
export function TeaHouseSite() {
  const teas = [
    ["Sencha", "First spring picking", "6"],
    ["Hojicha", "Roasted over charcoal", "5"],
    ["Matcha", "Whisked at your table", "8"],
    ["Mugicha", "Cold barley, no caffeine", "4"],
  ];
  return (
    <div className="flex min-h-dvh items-center p-5 sm:p-10">
      <div className="w-full max-w-sm bg-[#f6efdc] p-8 text-[#26352c] shadow-2xl shadow-black/40">
        <p className="text-sm font-medium">The pond is open 9 to 6</p>
        <h1 className={`mt-4 text-6xl leading-none ${serif}`}>Moss &amp; Kettle</h1>
        <p className="mt-4 leading-relaxed">A tea house with six tables, one garden and five very spoiled koi.</p>
        <div className="mt-7 border-t-2 border-[#26352c]">
          {teas.map(([name, about, price]) => (
            <div key={name} className="flex items-baseline justify-between border-b border-[#26352c]/25 py-3">
              <div>
                <h2 className={`text-2xl ${serif}`}>{name}</h2>
                <p className="text-sm">{about}</p>
              </div>
              <span className="tabular-nums">{price}</span>
            </div>
          ))}
        </div>
        <p className="mt-7 bg-[#c8401f] py-3.5 text-center font-medium text-white">Reserve a table</p>
      </div>
    </div>
  );
}

// ASCII Sky: a tool for developers, set in the characters the sky is made of.
export function TerminalSite() {
  return (
    <div className="flex min-h-dvh flex-col items-center px-5 pt-8 pb-24 text-center font-mono text-white">
      <p className="text-sm">cumulus v4.0 is out</p>
      <h1 className="mt-12 max-w-xl text-4xl font-bold tracking-tight text-shadow-lg sm:text-6xl">Ship to the cloud. Any cloud.</h1>
      <p className="mt-5 max-w-lg text-shadow-md">One command reads your project, picks the servers and puts it online.</p>
      <div className="mt-9 w-full max-w-xl rounded-lg border border-white/20 bg-[#070b1c]/90 text-left text-sm leading-7">
        <p className="border-b border-white/15 px-5 py-2.5">~/my-app</p>
        <div className="px-5 py-4">
          <p>$ cumulus up</p>
          <p className="text-[#9db4ff]">reading project ....... next.js</p>
          <p className="text-[#9db4ff]">building .............. 11.2s</p>
          <p className="text-[#9db4ff]">regions ............... fra, bom, iad</p>
          <p className="text-[#8ff0b4]">live at my-app.example</p>
        </div>
      </div>
    </div>
  );
}

// Saturn: an observatory. Text keeps to the left, and goes under the planet on a phone.
export function ObservatorySite() {
  const facts = [
    ["10.7 h", "One day on Saturn"],
    ["29 yr", "One trip around the Sun"],
    ["9.5", "Times wider than Earth"],
  ];
  return (
    <div className="flex min-h-dvh flex-col justify-between p-6 text-[#efe6d6] sm:p-12">
      <header className="flex gap-8 text-sm">
        <span className="font-semibold">Hollow Hill Observatory</span>
        <span className="hidden sm:inline">Tonight</span>
        <span className="hidden sm:inline">Visit</span>
      </header>
      <div className="mt-[45dvh] sm:mt-0">
        <h1 className={`text-6xl leading-[0.95] sm:text-8xl ${serif}`}>
          Ring
          <br />
          season
        </h1>
        <p className="mt-6 max-w-sm leading-relaxed">Saturn is up after dark all month. Come and see the rings through the big telescope, with your own eyes.</p>
        <p className="mt-7 inline-block border-b-2 border-[#efe6d6] pb-1 font-medium">Book a night on the hill</p>
      </div>
      <dl className="mt-12 flex flex-wrap gap-x-12 gap-y-6">
        {facts.map(([number, about]) => (
          <div key={about} className="flex flex-col-reverse">
            <dt className="text-sm">{about}</dt>
            <dd className={`text-4xl ${serif}`}>{number}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Ring Flyby: a planetarium show about the rings. The foot names the bands in the picture, from the outer edge in, as they lie from left to right.
export function PlanetariumSite() {
  const bands = [
    ["A ring", "The outer bright ring", "14,600 km"],
    ["Cassini Division", "The dark gap", "4,700 km"],
    ["B ring", "Wide and bright", "25,600 km"],
    ["C ring", "Thin and dark", "17,500 km"],
  ];
  return (
    <div className="flex min-h-dvh flex-col justify-between p-6 text-white sm:p-10">
      <div>
        <header className="flex items-baseline justify-between text-sm">
          <span className="text-base font-semibold">Northgate Planetarium</span>
          <span className="hidden gap-8 sm:flex">
            <span>Shows</span>
            <span>Visit</span>
            <span>Schools</span>
          </span>
          <span>Tickets</span>
        </header>
        <div className="mt-10 sm:mt-14">
          <h1 className={`max-w-lg text-5xl leading-none text-balance sm:text-7xl ${serif}`}>Inside Saturn&rsquo;s rings</h1>
          <p className="mt-5 max-w-sm leading-relaxed">Billions of pieces of ice, from grains of dust to blocks the size of a house, in a sheet about ten metres thick. Fly through it under our dome.</p>
          <p className="mt-6 inline-block rounded-full bg-[#f0d3a4] px-6 py-3 font-semibold text-[#1c1409]">See show times</p>
        </div>
      </div>
      <dl className="mt-8 grid grid-cols-2 bg-[#0b0908] sm:grid-cols-4">
        {bands.map(([name, about, width]) => (
          <div key={name} className="px-4 py-4 sm:px-5">
            <dt>
              <span className="block font-medium">{name}</span>
              <span className="text-sm text-[#e6cfae]">{about}</span>
            </dt>
            <dd className={`mt-2 text-2xl ${serif}`}>{width} wide</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

// Solar System: a weekly letter. The headline takes the open sky, and the planets are listed along the foot.
export function SpaceLetterSite() {
  const light = [
    ["Mercury", "3 min"],
    ["Venus", "6 min"],
    ["Earth", "8 min"],
    ["Mars", "13 min"],
    ["Jupiter", "43 min"],
    ["Saturn", "1 h 20"],
    ["Uranus", "2 h 40"],
    ["Neptune", "4 h 10"],
  ];
  return (
    <div className="flex min-h-dvh flex-col justify-between px-5 py-8 text-center text-white sm:px-10">
      <div>
        <h1 className="text-5xl leading-none font-semibold tracking-tighter text-balance sm:text-7xl">Eight Minutes</h1>
        <p className="mx-auto mt-5 max-w-md leading-relaxed text-balance">A letter about space, every Sunday. It takes as long to read as sunlight takes to reach you.</p>
        <p className="mt-6 inline-block rounded-md bg-[#ffb35c] px-6 py-3 font-semibold text-[#1a0d02]">Get the letter</p>
      </div>
      <div className="-mx-5 mt-[42dvh] -mb-8 bg-linear-to-t from-[#040409] from-40% px-5 pt-8 pb-8 sm:-mx-10 sm:px-10">
        <p className="mb-3 text-sm">How long sunlight takes to get there</p>
        <dl className="mx-auto grid max-w-6xl grid-cols-4 gap-y-4 text-shadow-md sm:grid-cols-8">
          {light.map(([planet, time]) => (
            <div key={planet} className={planet === "Earth" ? "text-[#ffc583]" : ""}>
              <dt className="text-sm">{planet}</dt>
              <dd className="font-semibold tabular-nums sm:text-lg">{time}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

// Planet Parade: a travel agent. The search bar lies on the Sun, under the places it can take you.
export function TravelSite() {
  const trip = [
    ["Where to", "Saturn, ring side"],
    ["Leaving", "Friday 9 May"],
    ["Travellers", "Two, one window"],
  ];
  return (
    <div className="flex min-h-dvh flex-col justify-between p-5 text-white sm:p-8">
      <div>
        <header className="flex items-center justify-between text-sm font-medium">
          <span className="text-lg font-bold tracking-tight">perihelion</span>
          <span className="hidden gap-8 sm:flex">
            <span>Trips</span>
            <span>Ships</span>
            <span>Packing list</span>
          </span>
          <span>My bookings</span>
        </header>
        <h1 className="mx-auto mt-10 max-w-4xl text-center text-5xl leading-[0.95] font-bold tracking-tighter text-balance sm:text-7xl">Skip the beach this year</h1>
      </div>
      <div className="mx-auto mt-[50dvh] grid w-full max-w-5xl grid-cols-2 overflow-hidden rounded-2xl bg-[#120709] sm:grid-cols-[1fr_1fr_1fr_auto]">
        {trip.map(([label, value]) => (
          <p key={label} className="border-r border-b border-white/15 px-4 py-4 sm:border-b-0 sm:px-6">
            <span className="block text-sm text-[#ffb491]">{label}</span>
            <span className="font-medium">{value}</span>
          </p>
        ))}
        <p className="grid place-items-center bg-[#ff6a2b] px-9 py-4 font-bold text-[#1d0803]">Find a seat</p>
      </div>
    </div>
  );
}

// Tree of Light: a family history service. Everything stays left of the tree, or above it on a phone.
export function FamilyTreeSite() {
  return (
    <div className="min-h-dvh p-6 text-white sm:p-10">
      <header className="flex items-baseline gap-8 text-sm">
        <span className="text-base font-semibold">Kinfolk</span>
        <span className="hidden sm:inline">Records</span>
        <span className="hidden sm:inline">Stories</span>
        <span className="hidden sm:inline">Pricing</span>
      </header>
      <div className="mt-8 max-w-sm sm:mt-[12dvh] sm:max-w-72 xl:max-w-sm">
        <h1 className="text-4xl leading-[1.05] font-semibold tracking-tight text-balance xl:text-5xl">Find the rest of your family tree</h1>
        <p className="mt-4 leading-relaxed text-[#c9d3ea]">Start with one surname. We search birth, marriage and ship records going back 400 years.</p>
        <p className="mt-6 flex max-w-xs items-center justify-between rounded-full bg-white py-1.5 pr-1.5 pl-5 text-[#4b5165]">
          <span>Your surname</span>
          <span className="rounded-full bg-[#d8311b] px-5 py-2.5 font-semibold text-white">Search</span>
        </p>
      </div>
    </div>
  );
}

// Saturn Rings: a maker of wedding rings. Everything sits in the dark at the bottom left, clear of the opening.
export function JewellerSite() {
  const metals = [
    ["Platinum", "$1,450"],
    ["White gold", "$980"],
    ["Recycled silver", "$240"],
  ];
  return (
    <div className="flex min-h-dvh flex-col justify-between p-6 text-white sm:p-10">
      <header className="flex items-baseline gap-8 text-sm">
        <span className={`text-2xl ${serif}`}>Orrin &amp; Vale</span>
        <span className="hidden sm:inline">Rings</span>
        <span className="hidden sm:inline">Engraving</span>
        <span className="hidden sm:inline">Workshop</span>
      </header>
      <div className="max-w-sm">
        <h1 className={`text-5xl leading-none text-balance sm:text-6xl ${serif}`}>Wedding rings, made by hand</h1>
        <p className="mt-4 leading-relaxed text-[#eceef3] sm:max-w-72 xl:max-w-sm">Two people, one bench, six weeks. We size, cast and polish every pair ourselves.</p>
        <div className="mt-6 hidden border-b border-white/25 text-sm sm:block sm:max-w-72 xl:max-w-sm">
          {metals.map(([metal, price]) => (
            <p key={metal} className="flex justify-between border-t border-white/25 py-2.5">
              <span>{metal}</span>
              <span className="tabular-nums">{price}</span>
            </p>
          ))}
        </div>
        <p className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-semibold text-[#0a0a0d]">Book a fitting</p>
      </div>
    </div>
  );
}

// Saturn Edge: a record player, as the rings turn like one. The text stays low on the left, under the level edge.
export function TurntableSite() {
  return (
    <div className="flex min-h-dvh flex-col justify-between p-6 text-white sm:p-10">
      <header className="flex items-baseline gap-8 text-sm">
        <span className="text-base font-semibold">Lowtide Audio</span>
        <span className="hidden sm:inline">Turntables</span>
        <span className="hidden sm:inline">Speakers</span>
        <span className="hidden sm:inline">Repairs</span>
      </header>
      <div>
        <h1 className="max-w-xl text-4xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl">Sit down for a whole side</h1>
        <p className="mt-4 max-w-md leading-relaxed text-[#eceef3]">The Lowtide One is a belt-drive turntable with a 4 kg platter, built to be repaired and not replaced.</p>
        <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="rounded-full bg-white px-6 py-3 font-semibold text-[#0a0a0d]">Order yours</span>
          <span>$690, ships in March</span>
        </p>
      </div>
    </div>
  );
}

// Success Path: a mentoring service. The text stays at the top left, clear of the road.
export function MentorSite() {
  return (
    <div className="min-h-dvh p-6 text-white sm:p-10">
      <header className="flex items-baseline gap-8 text-sm">
        <span className="text-base font-semibold">Longwalk</span>
        <span className="hidden sm:inline">Mentors</span>
        <span className="hidden sm:inline">How it works</span>
        <span className="hidden sm:inline">Pricing</span>
      </header>
      <div className="mt-8 max-w-md sm:mt-[13dvh]">
        <h1 className="text-4xl leading-[1.02] font-semibold tracking-tight text-balance sm:text-6xl">Learn from someone who got there</h1>
        <p className="mt-4 max-w-sm leading-relaxed text-[#dfe5f5]">We pair you with a mentor who has the job you want. One call a week, for as long as you need it.</p>
        <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="rounded-full bg-[#ffc46b] px-6 py-3 font-semibold text-[#1a1004]">Find a mentor</span>
          <span>First call is free</span>
        </p>
      </div>
    </div>
  );
}

// Star Falls: boat trips at night. The text stays on the left, on the dark side of the cliff.
export function NightBoatSite() {
  return (
    <div className="flex min-h-dvh flex-col p-6 text-white sm:p-10">
      <header className="flex items-baseline gap-6">
        <span className={`text-2xl ${serif}`}>Lantern &amp; Oar</span>
        <span className="text-sm text-[#ffc08a]">Tonight: clear sky, no moon</span>
      </header>
      <div className="mt-8 max-w-lg sm:my-auto">
        <h1 className={`text-5xl leading-[0.98] text-balance sm:text-7xl ${serif}`}>Row out when the stars come down</h1>
        <p className="mt-5 max-w-sm leading-relaxed text-[#d3def5]">Two hours on the lake after dark. We bring the boat, the lantern and a flask of tea.</p>
        <p className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="bg-[#ffc08a] px-6 py-3 font-semibold text-[#1c0f05]">Book a boat</span>
          <span>From 34 for two</span>
        </p>
      </div>
    </div>
  );
}

// Night Flight: the footer of a radio station's site. Only its links, in the sky, so the city stays clear.
export function LateRadioSite() {
  const columns = [
    ["Listen", "Live stream", "Schedule", "Podcasts", "Archive"],
    ["Station", "About us", "Hosts", "Careers", "Contact"],
    ["Take part", "Request a song", "Call the studio", "Events", "Advertise"],
    ["Follow", "Instagram", "YouTube", "Spotify", "X"],
  ];
  return (
    <footer className="min-h-dvh px-6 pt-10 text-[15px] text-[#b4c2de] sm:px-10 sm:pt-14">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-8 gap-y-9 border-t border-white/20 pt-8 sm:pt-10 md:grid-cols-4">
        {columns.map(([title, ...links]) => (
          <div key={title}>
            <h2 className="mb-4 font-semibold text-white">{title}</h2>
            {links.map((link) => (
              <p key={link} className="mt-2">
                {link}
              </p>
            ))}
          </div>
        ))}
      </div>
    </footer>
  );
}

// Grass Swing: a seed shop. A menu and a two-line headline in the sky, so the grass stays clear.
export function MeadowSeedSite() {
  return (
    <div className="flex min-h-dvh flex-col items-center px-6 pt-6 text-center text-white">
      <header className="flex w-full items-center justify-between text-sm">
        <span className={`text-2xl italic ${serif}`}>Tuft</span>
        <span className="hidden gap-7 rounded-full border border-white/30 bg-white/20 px-6 py-2.5 md:flex">
          <span>Seeds</span>
          <span>Turf</span>
          <span>Wildflowers</span>
          <span>Guides</span>
        </span>
        <span className="rounded-full border border-white/30 bg-white/20 px-5 py-2">Basket</span>
      </header>
      <h1 className="mt-[7vh] text-[clamp(3rem,min(9.5vw,17vh),9rem)] leading-[0.92] font-medium tracking-tight">
        <span className={`block font-normal italic ${serif}`}>Every meadow</span>
        starts small.
      </h1>
    </div>
  );
}

// Winged Tree: a honey maker, for the blossom and the wings. A menu and a short headline above the crown.
export function HoneySite() {
  return (
    <div className="flex min-h-dvh flex-col px-6 pt-6 text-[#1d0f33] sm:px-10">
      <header className="flex items-center justify-between text-sm">
        <span className="text-2xl tracking-tight">Orchard Hum</span>
        <span className="hidden gap-14 md:flex">
          <span>Our honey</span>
          <span>The bees</span>
          <span>Visit</span>
        </span>
        <span className="border-b border-current pb-0.5">Order a jar</span>
      </header>
      <h1 className="mt-[3vh] text-center text-[clamp(2.25rem,min(5.5vw,8.5vh),4.5rem)] leading-[1.12] tracking-tight">
        Honey from one
        <br />
        <span className="border-b-2 border-current">old cherry tree</span>
      </h1>
    </div>
  );
}

// Fresh Snow: a mountain hut. Snow gathers on the booking card and not on its button, as only the card is a SnowCatcher.
export function HutSite() {
  const stay = [
    ["Arrive", "Fri 16 January"],
    ["Leave", "Sun 18 January"],
    ["Beds", "Two, by the stove"],
  ];
  return (
    <div className="flex h-full flex-col px-6 pt-6 pb-[17dvh] text-white sm:px-10">
      <header className="flex items-center justify-between text-sm">
        <span className={`${serif} text-2xl`}>Larch Hut</span>
        <span className="hidden gap-8 sm:flex">
          <span>The rooms</span>
          <span>The way up</span>
          <span>Supper</span>
        </span>
      </header>
      <div className="m-auto w-full max-w-2xl text-center">
        <h1 className={`${serif} text-5xl leading-none text-balance sm:text-7xl`}>Snowed in, on purpose</h1>
        <p className="mt-4 text-lg text-[#c9ccd6]">Nine beds, one stove, and no road for four miles.</p>
        <SnowCatcher className="mt-20 sm:mt-24 rounded-2xl bg-[#23262e] p-6 text-left sm:p-8">
          <div className="grid gap-3 sm:grid-cols-3">
            {stay.map(([label, value]) => (
              <p key={label} className="flex items-baseline justify-between sm:block">
                <span className="block text-sm text-[#a3a8b8]">{label}</span>
                <span className="font-medium">{value}</span>
              </p>
            ))}
          </div>
          <p className="mt-7 rounded-xl bg-[#f0b48a] py-3.5 text-center font-semibold text-[#2a1a1c]">
            Ask for these nights
          </p>
        </SnowCatcher>
      </div>
    </div>
  );
}

// Dune Dusk: nights in a desert camp. All of it hangs in the sky, so the ridge and the sand stay free.
export function DesertCampSite() {
  return (
    <div className="flex min-h-dvh flex-col items-center px-6 pt-7 text-center text-[#0b2536]">
      <header className="flex w-full max-w-6xl items-center justify-between">
        <span className={`text-2xl ${serif}`}>Farsand</span>
        <span className="hidden gap-8 font-medium sm:flex">
          <span>The camp</span>
          <span>The drive</span>
          <span>Seasons</span>
        </span>
        <span className="font-medium">Call us</span>
      </header>
      <h1 className={`mt-[7vh] text-6xl leading-[0.95] text-balance lg:text-7xl xl:text-8xl ${serif}`}>
        Stay until the sand <em>goes cold</em>
      </h1>
      <p className="mt-5 max-w-md text-lg font-medium text-balance">Three nights in the dunes, eight guests, and a driver who knows every ridge.</p>
      <span className="mt-6 rounded-full bg-[#0b2536] px-7 py-3.5 font-medium text-[#fbe6dc]">See free nights</span>
    </div>
  );
}

// Mars Plain: a crew wanted for the trip. Everything large sits on the dark ground at the bottom left.
export function MarsCrewSite() {
  const trip = [
    ["Leaves", "October 2033"],
    ["On the way", "Seven months"],
    ["On the ground", "500 days"],
  ];
  return (
    <div className="flex min-h-dvh flex-col justify-between px-6 pt-6 pb-8 text-white sm:px-10">
      <header className="flex items-center justify-between text-sm font-medium">
        <span className="text-xl font-bold tracking-tight">Farground</span>
        <span className="hidden gap-8 sm:flex">
          <span>The ship</span>
          <span>The base</span>
          <span>Training</span>
        </span>
        <span>Questions</span>
      </header>
      <div>
        <h1 className="text-6xl leading-[0.88] font-black tracking-tighter uppercase sm:text-[clamp(5rem,9vw,9rem)]">
          Four seats
          <br />
          to Mars
        </h1>
        <div className="mt-7 flex flex-wrap items-end gap-x-10 gap-y-5">
          {trip.map(([label, value]) => (
            <p key={label}>
              <span className="block text-sm text-[#f0c3ab]">{label}</span>
              <span className="text-lg font-semibold">{value}</span>
            </p>
          ))}
          <p className="bg-white px-6 py-3.5 font-bold text-[#4a150b]">Apply for the crew</p>
        </div>
      </div>
    </div>
  );
}

// Glass Folds: a perfume. The name fills the page and turns dark where a pale fold passes behind it.
export function PerfumeSite() {
  return (
    <div className="flex min-h-dvh flex-col justify-between p-6 text-white sm:p-10">
      <header className="flex items-center justify-between text-sm">
        <span className="rounded-full bg-black/80 px-4 py-2">Maison Verrier</span>
        <span className="rounded-full bg-black/80 px-4 py-2">Bag (0)</span>
      </header>
      <h1 className={`text-center text-[24vw] leading-none mix-blend-difference ${serif}`}>Nacre</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-xs bg-black/80 p-5 text-sm leading-relaxed">Cold iris, wet stone and a little smoke. It opens like rain on a window and stays until morning.</p>
        <p className="flex items-center gap-8 bg-white py-4 pr-4 pl-6 text-black">
          <span>50 ml, 140 EUR</span>
          <span className="bg-black px-5 py-2.5 text-white">Add to bag</span>
        </p>
      </div>
    </div>
  );
}

// Glass Wisps: an album. A track list down one side, and the player along the bottom.
export function AlbumSite() {
  const tracks = [
    ["Low Tide", "4:12"],
    ["Glass Animal", "3:38"],
    ["What the Dark Keeps", "5:51"],
    ["Slow Signal", "4:04"],
    ["Undertow", "6:27"],
    ["Surface", "2:45"],
  ];
  return (
    <div className="flex min-h-dvh flex-col text-white">
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-14 md:grid-cols-2">
        <div>
          <p className="text-[#9cc6ea]">Ines Halloran</p>
          <h1 className={`mt-2 text-7xl leading-none italic sm:text-9xl ${serif}`}>Undertow</h1>
          <p className="mt-6 max-w-sm leading-relaxed">Six songs recorded at night, in one room, with the lights off.</p>
        </div>
        <ol className="bg-black/70">
          {tracks.map(([name, length], i) => (
            <li key={name} className={`flex gap-6 border-t border-white/20 px-3 py-4 ${i === 4 ? "bg-[#9cc6ea] text-black" : ""}`}>
              <span className="w-4 tabular-nums">{i + 1}</span>
              <span className="flex-1 font-medium">{name}</span>
              <span className="tabular-nums">{length}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex items-center gap-5 border-t border-white/20 bg-black/85 px-6 py-5 text-sm">
        <span className="font-medium">Undertow</span>
        <span className="tabular-nums">2:10</span>
        <span className="h-1 flex-1 bg-white/25">
          <span className="block h-full w-1/3 bg-[#9cc6ea]" />
        </span>
        <span className="tabular-nums">6:27</span>
      </div>
    </div>
  );
}

// Glass Loop: a design studio. Everything stays left of the loop, or under it on a phone.
export function StudioSite() {
  const work = [
    ["Orrin Bikes", "Identity"],
    ["Museum of Salt", "Website"],
    ["Pilot Coffee", "Packaging"],
  ];
  return (
    <div className="flex min-h-dvh flex-col justify-between p-6 text-[#17142b] sm:p-12">
      <header className="flex gap-10 font-medium">
        <span className="text-xl font-bold tracking-tight">loop&amp;co</span>
        <span className="hidden self-center text-sm sm:inline">Work</span>
        <span className="hidden self-center text-sm sm:inline">Studio</span>
      </header>
      <div className="mt-[56dvh] max-w-md sm:mt-0">
        <h1 className="text-5xl leading-[1.02] font-bold tracking-tighter sm:text-6xl">We bend brands into shape.</h1>
        <p className="mt-5 text-lg leading-relaxed">A studio of seven in Lisbon. Small on purpose, busy by accident.</p>
      </div>
      <div className="mt-10 max-w-sm">
        {work.map(([client, kind]) => (
          <p key={client} className="flex justify-between border-t border-[#17142b]/30 py-3">
            <span className="font-semibold">{client}</span>
            <span>{kind}</span>
          </p>
        ))}
        <p className="mt-4 inline-block rounded-full bg-[#17142b] px-6 py-3 font-medium text-white">Start a project</p>
      </div>
    </div>
  );
}

// Fluted Glass: a conference. Columns, like the ribs, in the dark half above the light.
export function ConferenceSite() {
  const speakers = [
    ["Ada Ferrant", "Colour after screens"],
    ["Teo Lindqvist", "Type that listens"],
    ["Noor Baig", "The end of the grid"],
    ["June Okafor", "Light as material"],
  ];
  return (
    <div className="min-h-dvh px-6 pt-7 pb-[40dvh] text-white sm:px-10">
      <div className="flex items-start justify-between gap-6">
        <h1 className="text-6xl leading-[0.85] font-black tracking-tighter uppercase sm:text-[9.5rem]">Prism</h1>
        <p className="shrink-0 text-right text-lg leading-tight font-bold sm:text-3xl">
          12 to 14 June
          <br />
          Rotterdam
        </p>
      </div>
      <div className="mt-8 grid gap-x-6 gap-y-5 sm:grid-cols-4">
        {speakers.map(([name, talk]) => (
          <div key={name} className="border-t-2 border-white pt-3">
            <h2 className="font-bold">{name}</h2>
            <p>{talk}</p>
          </div>
        ))}
      </div>
      <p className="mt-8 inline-block bg-white px-6 py-3.5 font-bold text-[#120d24]">Get a ticket, 290 EUR</p>
    </div>
  );
}

// Glass Rings: an open-air theatre, as the rings lie like its rows of seats. The plays are the headline, and the way in is where the stage would be.
export function OpenAirTheatreSite() {
  const plays = [
    ["Medea", "4 to 15 June"],
    ["The Birds", "18 to 29 June"],
    ["Antigone", "2 to 13 July"],
  ];
  return (
    <div className="flex min-h-dvh flex-col items-center px-6 pt-7 pb-8 text-center text-white">
      <p className="font-medium">The Hollow, open-air theatre</p>
      <h1 className="sr-only">Summer season</h1>
      <ul className="mt-[4vh] flex flex-wrap justify-center gap-x-14 gap-y-4">
        {plays.map(([play, dates]) => (
          <li key={play}>
            <span className={`block text-5xl leading-none sm:text-7xl ${serif}`}>{play}</span>
            <span className="mt-2 block">{dates}</span>
          </li>
        ))}
      </ul>
      <p className="mt-auto rounded-full bg-[#fff6dc] px-7 py-3.5 font-semibold text-[#06211d]">Choose your seats</p>
    </div>
  );
}

// Glass Blocks: a hotel that sells its view. The words stay in the dark sky and the booking bar at the foot, so the boat is in view.
export function HotelSite() {
  const stay = [
    ["Arrive", "Fri 9 May"],
    ["Leave", "Sun 11 May"],
    ["Room", "Bay view"],
  ];
  return (
    <div className="flex min-h-dvh flex-col items-center px-6 pt-6 pb-6 text-center text-white">
      <header className="flex w-full max-w-6xl items-center justify-between text-sm font-medium">
        <span className={`text-2xl ${serif}`}>Hotel Westerly</span>
        <span className="hidden gap-8 sm:flex">
          <span>Rooms</span>
          <span>Restaurant</span>
          <span>Sailing</span>
        </span>
        <span>Sunset today 20:42</span>
      </header>
      <h1 className={`mt-[5vh] text-5xl leading-none text-balance text-shadow-lg sm:text-7xl ${serif}`}>Every room looks west</h1>
      <p className="mt-4 max-w-md text-lg text-balance text-shadow-md">Nineteen rooms on the bay. Watch the boats come home from your bed.</p>
      <div className="mt-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-x-8 gap-y-3 bg-[#fff3e2] p-3 pl-6 text-left text-[#2a1238]">
        {stay.map(([label, value]) => (
          <p key={label}>
            <span className="block text-sm">{label}</span>
            <span className="font-semibold">{value}</span>
          </p>
        ))}
        <p className="bg-[#c93a2b] px-6 py-3.5 font-semibold text-white">Find a room</p>
      </div>
    </div>
  );
}

// Ferrofluid: a loudspeaker. One line across the sky, and the order bar along the bottom.
export function SpeakerSite() {
  return (
    <div className="flex min-h-dvh flex-col justify-between p-5 text-[#1c0508] sm:p-8">
      <div>
        <header className="flex justify-between font-semibold">
          <span>Polar Audio</span>
          <span>Shop</span>
        </header>
        <h1 className="mt-4 text-center text-[13vw] leading-[0.9] font-black tracking-tighter uppercase">Feel the pull</h1>
      </div>
      <div className="mt-[45dvh] grid gap-5 rounded-2xl bg-[#1c0508] p-5 text-[#ffe3c4] sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-center">
        <div>
          <h2 className="text-xl font-bold">Polar One</h2>
          <p className="text-sm">A bass speaker with a magnet the size of a dinner plate.</p>
        </div>
        <p className="text-sm">
          <strong className="block text-lg">18 Hz</strong> Lowest note
        </p>
        <p className="text-sm">
          <strong className="block text-lg">14 kg</strong> Mostly magnet
        </p>
        <p className="rounded-xl bg-[#ff7a35] px-6 py-4 text-center font-bold text-[#1c0508]">Order, 890 EUR</p>
      </div>
    </div>
  );
}

// Glass Drops: a money app. A phone in the clear middle, with words to either side.
export function WalletSite() {
  const spent = [
    ["Corner Bakery", "4.80"],
    ["Night bus", "2.50"],
    ["Mum", "60.00"],
    ["Bookshop", "18.20"],
  ];
  return (
    <div className="mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-6 py-12 md:grid-cols-[1fr_19rem_1fr] md:gap-14">
      <div className="md:text-right">
        <p className="text-lg font-semibold">Droplet</p>
        <h1 className="mt-3 text-5xl leading-none font-semibold tracking-tight">Money that moves like water</h1>
      </div>
      <div className={`mx-auto w-full max-w-76 rounded-[2.5rem] p-3 shadow-2xl shadow-black/20 ${frost}`}>
        <div className="rounded-[2rem] bg-[light-dark(#fff,#0d0d14)] p-6">
          <p className="text-sm">Balance</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">1,284.50</p>
          <div className="mt-6 grid grid-cols-2 gap-2 text-center text-sm font-medium">
            <span className={`rounded-full py-3 ${solid}`}>Send</span>
            <span className="rounded-full bg-current/10 py-3">Request</span>
          </div>
          <div className="mt-7 text-sm">
            {spent.map(([where, much]) => (
              <p key={where} className="flex justify-between border-t border-current/15 py-3.5">
                <span>{where}</span>
                <span className="tabular-nums">{much}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
      <div>
        <p className="max-w-xs text-lg leading-relaxed">Split a dinner, pay a friend or save for the sea. It arrives before you put your phone down.</p>
        <p className={`mt-6 inline-block rounded-full px-6 py-3 font-medium ${solid}`}>Get the app</p>
      </div>
    </div>
  );
}

// Ink Flow: an art week. Tiles of clear glass, with the ink running between and under them.
export function ArtWeekSite() {
  const days = [
    ["Mon", "Paper marbling for beginners"],
    ["Wed", "Night opening, all floors"],
    ["Fri", "Live painting with Sol Arden"],
    ["Sun", "The big print swap"],
  ];
  return (
    <div className="mx-auto grid min-h-dvh max-w-7xl gap-4 p-4 sm:p-6 md:grid-cols-4 md:grid-rows-[1.5fr_1fr]">
      <LiquidGlass className="flex flex-col justify-between gap-16 rounded-[2.75rem] p-8 sm:p-11 md:col-span-3">
        <p className="text-lg font-semibold">4 to 10 May, Dockside Halls</p>
        <h1 className="text-6xl leading-[0.88] font-black tracking-tighter sm:text-8xl lg:text-9xl">Wet Paint Week</h1>
      </LiquidGlass>
      <div className="flex min-h-56 flex-col justify-end gap-4 md:min-h-0">
        <LiquidGlass className="rounded-full py-6 text-center text-lg font-semibold">Program</LiquidGlass>
        <LiquidGlass className="rounded-full py-6 text-center text-lg font-semibold">Get a pass</LiquidGlass>
      </div>
      <div className="hidden md:block" />
      <LiquidGlass className="rounded-[2.75rem] p-8 sm:px-10 md:col-span-2">
        {days.map(([day, what]) => (
          <p key={day} className="flex gap-6 border-b border-current/25 py-2.5 last:border-0">
            <span className="w-10 font-bold">{day}</span>
            <span className="font-medium">{what}</span>
          </p>
        ))}
      </LiquidGlass>
      <LiquidGlass className="flex flex-col justify-between gap-8 rounded-[2.75rem] p-8 sm:p-10">
        <p className="text-7xl font-black tracking-tighter">62</p>
        <p className="font-medium">artists, one very messy building</p>
      </LiquidGlass>
    </div>
  );
}

// Still Water: a notebook app, longer than the window, so the page scrolls over the water.
export function NotesSite() {
  const notes = ["Spring launch", "Interview: Mara", "Pricing ideas", "Reading list", "Studio move"];
  const tasks = ["Book the small room", "Write the closing line", "Pick the cover photo"];
  const points = [
    ["Write it once", "Notes link themselves to the project they belong to, so nothing is filed twice."],
    ["Find it fast", "Search reads what you meant, across every page, picture and voice memo."],
    ["Share the calm", "Send one link. People see the finished page and none of the drafts."],
  ];
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24">
      <header className={`mx-auto mt-5 flex h-14 max-w-2xl items-center justify-between rounded-full pr-2 pl-6 text-sm font-medium ${frost}`}>
        <span className="text-base font-semibold">Fathom Notes</span>
        <span className="hidden gap-7 sm:flex">
          <span>Features</span>
          <span>Pricing</span>
          <span>Journal</span>
        </span>
        <span className={`rounded-full px-4 py-2 ${solid}`}>Sign in</span>
      </header>
      <section className="flex flex-col items-center gap-6 pt-20 pb-14 text-center">
        <h1 className="max-w-4xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">A quiet place for loud ideas</h1>
        <p className="max-w-xl text-lg font-medium text-balance">One notebook for everything your team is thinking about, with room left to think.</p>
        <span className={`rounded-full px-6 py-3 font-medium ${solid}`}>Start writing</span>
      </section>
      <section className={`grid overflow-hidden rounded-3xl text-sm shadow-2xl shadow-black/20 md:grid-cols-[13rem_1fr_16rem] ${frost}`}>
        <div className="hidden border-r border-current/10 p-5 md:block">
          <h2 className="mb-3 px-3 font-semibold">Notes</h2>
          {notes.map((note, i) => (
            <p key={note} className={`rounded-lg px-3 py-2 ${i ? "" : "bg-current/10 font-medium"}`}>
              {note}
            </p>
          ))}
        </div>
        <div className="p-7 text-base leading-relaxed sm:p-10">
          <h2 className="text-3xl font-semibold tracking-tight">Spring launch</h2>
          <p className="mt-4">Open with the empty desk. No product for the first ten seconds, only the sound of the room. Then one hand, one pen, and the line we all liked.</p>
          <p className="mt-6">Mara thinks the ending is too neat. She may be right, so keep both versions until Friday.</p>
        </div>
        <div className="border-t border-current/10 p-7 md:border-t-0 md:border-l">
          <h2 className="mb-4 font-semibold">Before Friday</h2>
          {tasks.map((task) => (
            <p key={task} className="flex items-center gap-3 py-2">
              <span className="size-4 shrink-0 rounded-full border-2 border-current" />
              {task}
            </p>
          ))}
        </div>
      </section>
      <section className="mt-16 grid gap-10 md:grid-cols-3">
        {points.map(([title, text]) => (
          <div key={title}>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-2 leading-relaxed">{text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
