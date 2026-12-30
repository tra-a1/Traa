export async function fetchLiveApiContext(prompt: string): Promise<string> {
  const q = prompt.toLowerCase();
  const results: string[] = [];

  try {
    // 1. Live Crypto Prices (CoinGecko)
    if (/(btc|bitcoin|eth|ethereum|sol|solana|crypto|កាក់|គ្រីបតូ)/i.test(q)) {
      const res = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd",
        { signal: AbortSignal.timeout(2500) }
      );
      if (res.ok) {
        const data = await res.json();
        results.push(
          `[Live Crypto Prices USD]: Bitcoin: $${data.bitcoin?.usd ?? "N/A"}, Ethereum: $${data.ethereum?.usd ?? "N/A"}, Solana: $${data.solana?.usd ?? "N/A"}`
        );
      }
    }

    // 2. Live Weather for Phnom Penh / Cambodia (Open-Meteo)
    if (/(weather|អាកាសធាតុ|ភ្លៀង|ក្តៅ|ត្រជាក់|សីតុណ្ហភាព)/i.test(q)) {
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?latitude=11.5564&longitude=104.9282&current=temperature_2m,relative_humidity_2m,wind_speed_10m",
        { signal: AbortSignal.timeout(2500) }
      );
      if (res.ok) {
        const data = await res.json();
        const c = data.current;
        if (c) {
          results.push(
            `[Live Weather Phnom Penh]: Temp ${c.temperature_2m}°C, Humidity ${c.relative_humidity_2m}%, Wind ${c.wind_speed_10m} km/h`
          );
        }
      }
    }

    // 3. Exchange Rate USD -> KHR (Open ExchangeRate)
    if (/(khr|riel|រៀល|ដុល្លារ|exchange|អត្រាប្តូរប្រាក់)/i.test(q)) {
      const res = await fetch("https://open.er-api.com/v6/latest/USD", {
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.rates?.KHR) {
          results.push(`[Live Exchange Rate]: 1 USD = ${data.rates.KHR} KHR`);
        }
      }
    }

    // 4. Security: IP Address Lookup (ipwho.is)
    const ipMatch = prompt.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    if (ipMatch) {
      const res = await fetch(`https://ipwho.is/${ipMatch[0]}`, {
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.success) {
          results.push(
            `[Live Security IP Lookup ${ipMatch[0]}]: Country: ${data.country}, City: ${data.city}, ISP: ${data.connection?.isp || "N/A"}, Org: ${data.connection?.org || "N/A"}`
          );
        }
      }
    }

    // 5. Security: CVE Vulnerability Lookup (cve.circl.lu)
    const cveMatch = prompt.match(/CVE-\d{4}-\d{4,7}/i);
    if (cveMatch) {
      const cveId = cveMatch[0].toUpperCase();
      const res = await fetch(`https://cve.circl.lu/api/cve/${cveId}`, {
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.id) {
          results.push(
            `[Live Security CVE ${cveId}]: CVSS: ${data.cvss ?? "N/A"}, Summary: ${data.summary ?? "N/A"}`
          );
        }
      }
    }

    // 6. Security: Domain DNS Lookup (dns.google)
    if (/(dns|domain|whois|security|សុវត្ថិភាព|ឆែក)/i.test(q)) {
      const domainMatch = prompt.match(/\b([a-z0-9-]+\.[a-z]{2,})\b/i);
      if (domainMatch) {
        const res = await fetch(
          `https://dns.google/resolve?name=${encodeURIComponent(domainMatch[1])}&type=A`,
          { signal: AbortSignal.timeout(2500) }
        );
        if (res.ok) {
          const data = await res.json();
          const ips = (data.Answer || []).map((a: { data: string }) => a.data).join(", ");
          results.push(
            `[Live DNS Security ${domainMatch[1]}]: Status=${data.Status}, IPs=${ips || "None"}`
          );
        }
      }
    }
  } catch {
    // Ignore timeout/network errors so chat never slows down
  }

  return results.length > 0
    ? `\n\nReal-time API Data (use this if relevant):\n${results.join("\n")}`
    : "";
}
