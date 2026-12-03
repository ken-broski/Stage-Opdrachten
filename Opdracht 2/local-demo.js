(function () {
  const STORAGE_KEY = "buurthuis-gultekin-demo-v1";
  const SESSION_KEY = "buurthuis-gultekin-demo-employee";
  const EMPLOYEE_EMAIL = "werk.hgken@gmail.com";
  const EMPLOYEE_PASSWORD = "demo2026";

  function makeDate(daysAhead) {
    const date = new Date();
    date.setDate(date.getDate() + daysAhead);
    date.setHours(18, 30, 0, 0);
    return date.toISOString();
  }

  function initialData() {
    return {
      version: 1,
      categories: [
        { id: 1, name: "Workshops" },
        { id: 2, name: "Lezingen" },
        { id: 3, name: "Samen in de buurt" }
      ],
      events: [
        {
          id: 1,
          category_id: 1,
          title: "Website maken met alleen HTML",
          description: "Leer hoe je met HTML een eenvoudige website opbouwt. We behandelen de basis en maken samen een eerste webpagina. Ervaring is niet nodig.",
          date_time: makeDate(7),
          location: "Activiteitenruimte",
          image_url: "",
          capacity: 12,
          status: "published"
        },
        {
          id: 2,
          category_id: 2,
          title: "Opstand van het Ottomaanse Rijk",
          description: "Ontdek de historische achtergrond van de opstand van het Ottomaanse Rijk. We bespreken de belangrijkste gebeurtenissen en hun gevolgen.",
          date_time: makeDate(14),
          location: "Grote zaal",
          image_url: "",
          capacity: 24,
          status: "published"
        },
        {
          id: 3,
          category_id: 3,
          title: "Samen koken: baklava maken",
          description: "Ontmoet buurtgenoten en doe mee aan een gezellige activiteit. Kom kennismaken, praat bij en ontdek wat er samen in de buurt te doen is.",
          date_time: makeDate(21),
          location: "Buurthuis",
          image_url: "",
          capacity: 16,
          status: "published"
        }
      ],
      registrations: []
    };
  }

  function readData() {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      const data = initialData();
      writeData(data);
      return data;
    }

    let data;
    try {
      data = JSON.parse(stored);
    } catch {
      throw new Error("De lokale demodata is beschadigd. Wis de sitegegevens van deze website en laad opnieuw.");
    }
    if (
      !data ||
      data.version !== 1 ||
      !Array.isArray(data.categories) ||
      !Array.isArray(data.events) ||
      !Array.isArray(data.registrations)
    ) {
      throw new Error("De lokale demodata heeft een onbekend formaat. Wis de sitegegevens van deze website en laad opnieuw.");
    }
    const restoredEvents = [
      {
        id: 1,
        previousTitle: "Maak je eigen vaas van klei",
        title: "Website maken met alleen HTML",
        description: "Leer hoe je met HTML een eenvoudige website opbouwt. We behandelen de basis en maken samen een eerste webpagina. Ervaring is niet nodig."
      },
      {
        id: 2,
        previousTitle: "Kleine stappen naar een groenere tuin",
        title: "Opstand van het Ottomaanse Rijk",
        description: "Ontdek de historische achtergrond van de opstand van het Ottomaanse Rijk. We bespreken de belangrijkste gebeurtenissen en hun gevolgen."
      }
    ];
    let restored = false;
    for (const original of restoredEvents) {
      const event = data.events.find((item) => item.id === original.id && item.title === original.previousTitle);
      if (event) {
        event.title = original.title;
        event.description = original.description;
        restored = true;
      }
    }
    if (restored) writeData(data);
    return data;
  }

  function writeData(data) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  function parseBody(options) {
    if (!options.body) return {};
    try {
      return JSON.parse(options.body);
    } catch {
      throw new Error("De verstuurde gegevens zijn ongeldig.");
    }
  }

  function nextId(items) {
    return items.reduce((largest, item) => Math.max(largest, item.id), 0) + 1;
  }

  function requiredText(value, label, maxLength) {
    if (typeof value !== "string" || !value.trim()) throw new Error(`Vul ${label} in.`);
    const text = value.trim();
    if (text.length > maxLength) throw new Error(`${label} mag maximaal ${maxLength} tekens bevatten.`);
    return text;
  }

  function validatedEvent(body, data) {
    const title = requiredText(body.title, "een titel", 150);
    const description = requiredText(body.description, "een beschrijving", 5000);
    const location = requiredText(body.location, "een locatie", 200);
    const date = new Date(body.date_time);
    if (typeof body.date_time !== "string" || !Number.isFinite(date.getTime()) || date <= new Date()) {
      throw new Error("Kies een geldige datum en tijd in de toekomst.");
    }
    const capacity = Number(body.capacity);
    if (!Number.isSafeInteger(capacity) || capacity <= 0) {
      throw new Error("Het maximumaantal deelnemers moet een positief geheel getal zijn.");
    }
    const categoryId = Number(body.category_id);
    if (!data.categories.some((category) => category.id === categoryId)) {
      throw new Error("Kies een bestaande categorie.");
    }
    if (!["draft", "published", "cancelled"].includes(body.status)) {
      throw new Error("Kies de status concept, gepubliceerd of geannuleerd.");
    }
    return {
      title,
      description,
      location,
      date_time: date.toISOString(),
      capacity,
      category_id: categoryId,
      status: body.status,
      image_url: typeof body.image_url === "string" ? body.image_url.trim() : ""
    };
  }

  function withStats(event, data) {
    const active = data.registrations.filter(
      (registration) => registration.event_id === event.id && registration.status === "active"
    ).length;
    const category = data.categories.find((item) => item.id === event.category_id);
    return {
      ...event,
      category_name: category ? category.name : "Overig",
      active_registrations: active,
      available_places: Math.max(0, event.capacity - active)
    };
  }

  function requireEmployee() {
    if (window.sessionStorage.getItem(SESSION_KEY) !== EMPLOYEE_EMAIL) {
      throw new Error("Log in om deze beheerfunctie te gebruiken.");
    }
  }

  function csvCell(value) {
    let text = String(value ?? "");
    if (/^[\s]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  }

  function csvHref(eventId) {
    requireEmployee();
    const data = readData();
    const rows = [["Naam", "E-mailadres", "Status", "Aangemeld op"]];
    data.registrations
      .filter((registration) => registration.event_id === Number(eventId))
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .forEach((registration) => rows.push([
        registration.name,
        registration.email,
        registration.status === "active" ? "Actief" : "Geannuleerd",
        new Date(registration.created_at).toLocaleString("nl-NL")
      ]));
    const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(";")).join("\r\n")}`;
    return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  }

  async function request(url, options = {}) {
    const pathname = new URL(url, window.location.href).pathname;
    const method = (options.method || "GET").toUpperCase();
    const body = parseBody(options);
    const data = readData();

    if (method === "GET" && pathname === "/api/admin/me") {
      const email = window.sessionStorage.getItem(SESSION_KEY);
      return { authenticated: email === EMPLOYEE_EMAIL, email: email === EMPLOYEE_EMAIL ? email : null };
    }
    if (method === "POST" && pathname === "/api/admin/login") {
      if (
        typeof body.email !== "string" ||
        body.email.toLowerCase() !== EMPLOYEE_EMAIL ||
        body.password !== EMPLOYEE_PASSWORD
      ) {
        throw new Error("E-mailadres of wachtwoord is onjuist.");
      }
      window.sessionStorage.setItem(SESSION_KEY, EMPLOYEE_EMAIL);
      return { email: EMPLOYEE_EMAIL };
    }
    if (method === "POST" && pathname === "/api/admin/logout") {
      window.sessionStorage.removeItem(SESSION_KEY);
      return { message: "Je bent uitgelogd." };
    }

    if (method === "GET" && pathname === "/api/categories") {
      return data.categories.slice().sort((a, b) => a.name.localeCompare(b.name, "nl"));
    }
    if (method === "GET" && pathname === "/api/events") {
      const now = Date.now();
      return data.events
        .filter((event) => event.status === "published" && new Date(event.date_time).getTime() > now)
        .sort((a, b) => a.date_time.localeCompare(b.date_time))
        .map((event) => withStats(event, data));
    }
    const publicEventMatch = pathname.match(/^\/api\/events\/(\d+)$/);
    if (method === "GET" && publicEventMatch) {
      const event = data.events.find(
        (item) => item.id === Number(publicEventMatch[1]) && item.status !== "draft"
      );
      if (!event) throw new Error("Deze activiteit is niet gevonden.");
      return withStats(event, data);
    }
    if (method === "POST" && pathname === "/api/registrations") {
      const eventId = Number(body.event_id);
      const event = data.events.find((item) => item.id === eventId);
      const name = requiredText(body.name, "je naam", 120);
      const email = requiredText(body.email, "een e-mailadres", 254);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Vul een geldig e-mailadres in.");
      if (!event || event.status !== "published" || new Date(event.date_time) <= new Date()) {
        throw new Error("Deze activiteit is niet beschikbaar om te boeken.");
      }
      if (data.registrations.some(
        (registration) => registration.event_id === eventId &&
          registration.email.toLowerCase() === email.toLowerCase() &&
          registration.status === "active"
      )) {
        throw new Error("Dit e-mailadres is al aangemeld voor deze activiteit.");
      }
      const active = data.registrations.filter(
        (registration) => registration.event_id === eventId && registration.status === "active"
      ).length;
      if (active >= event.capacity) throw new Error("Deze activiteit is inmiddels volgeboekt.");
      const registration = {
        id: nextId(data.registrations),
        event_id: eventId,
        name,
        email,
        status: "active",
        created_at: new Date().toISOString()
      };
      data.registrations.push(registration);
      writeData(data);
      return { id: registration.id, message: "Je aanmelding is bevestigd." };
    }

    if (pathname.startsWith("/api/admin/")) requireEmployee();
    if (method === "GET" && pathname === "/api/admin/dashboard") {
      const now = new Date().toISOString();
      const upcoming = data.events.filter((event) => event.status === "published" && event.date_time > now);
      const eventIds = new Set(upcoming.map((event) => event.id));
      const activeRegistrations = data.registrations.filter(
        (registration) => registration.status === "active" && eventIds.has(registration.event_id)
      ).length;
      return { upcoming_events: upcoming.length, active_registrations: activeRegistrations };
    }
    if (method === "GET" && pathname === "/api/admin/categories") {
      return data.categories.slice().sort((a, b) => a.name.localeCompare(b.name, "nl"));
    }
    if (method === "GET" && pathname === "/api/admin/events") {
      return data.events
        .slice()
        .sort((a, b) => b.date_time.localeCompare(a.date_time))
        .map((event) => withStats(event, data));
    }
    const participantsMatch = pathname.match(/^\/api\/admin\/events\/(\d+)\/registrations$/);
    if (method === "GET" && participantsMatch) {
      const eventId = Number(participantsMatch[1]);
      if (!data.events.some((event) => event.id === eventId)) throw new Error("Deze activiteit is niet gevonden.");
      return data.registrations
        .filter((registration) => registration.event_id === eventId)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    if (method === "POST" && pathname === "/api/admin/registrations/reset") {
      const deleted = data.registrations.length;
      data.registrations = [];
      writeData(data);
      return { deleted };
    }
    if (method === "POST" && pathname === "/api/admin/categories") {
      const name = requiredText(body.name, "een categorienaam", 80);
      if (data.categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
        throw new Error("Deze categorienaam bestaat al.");
      }
      const category = { id: nextId(data.categories), name };
      data.categories.push(category);
      writeData(data);
      return { id: category.id, name: category.name };
    }
    const categoryMatch = pathname.match(/^\/api\/admin\/categories\/(\d+)$/);
    if (method === "PUT" && categoryMatch) {
      const category = data.categories.find((item) => item.id === Number(categoryMatch[1]));
      if (!category) throw new Error("Deze categorie is niet gevonden.");
      const name = requiredText(body.name, "een categorienaam", 80);
      if (data.categories.some((item) => item.id !== category.id && item.name.toLowerCase() === name.toLowerCase())) {
        throw new Error("Deze categorienaam bestaat al.");
      }
      category.name = name;
      writeData(data);
      return { id: category.id, name: category.name };
    }
    if (method === "POST" && pathname === "/api/admin/events") {
      const event = { id: nextId(data.events), ...validatedEvent(body, data) };
      data.events.push(event);
      writeData(data);
      return { id: event.id };
    }
    const eventMatch = pathname.match(/^\/api\/admin\/events\/(\d+)$/);
    if (method === "PUT" && eventMatch) {
      const event = data.events.find((item) => item.id === Number(eventMatch[1]));
      if (!event) throw new Error("Deze activiteit is niet gevonden.");
      const updated = validatedEvent(body, data);
      const active = data.registrations.filter(
        (registration) => registration.event_id === event.id && registration.status === "active"
      ).length;
      if (updated.capacity < active) {
        throw new Error(`De capaciteit kan niet lager zijn dan de ${active} actieve aanmeldingen.`);
      }
      Object.assign(event, updated);
      writeData(data);
      return { id: event.id };
    }
    const cancelMatch = pathname.match(/^\/api\/admin\/registrations\/(\d+)\/cancel$/);
    if (method === "POST" && cancelMatch) {
      const registration = data.registrations.find(
        (item) => item.id === Number(cancelMatch[1]) && item.status === "active"
      );
      if (!registration) throw new Error("Deze actieve aanmelding is niet gevonden.");
      registration.status = "cancelled";
      writeData(data);
      return { message: "De aanmelding is geannuleerd." };
    }

    throw new Error("Deze lokale demo-functie bestaat niet.");
  }

  window.localDemo = { request, csvHref };
})();
