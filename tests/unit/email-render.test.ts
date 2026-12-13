import { describe, expect, it } from "vitest";
import { campaignEmail, richToEmail } from "@/lib/email-render";

const SITE = "https://site.test";

describe("panel e-mails", () => {
  it("turns the news format into e-mail HTML and plain text", () => {
    const { html, text } = richToEmail("## Bahreyn\n\nİlk **yarış** [takvim](/tr/f1)\n\n- bir\n- iki\n\n> alıntı", SITE);
    expect(html).toContain("<h2");
    expect(html).toContain("<strong>yarış</strong>");
    expect(html).toContain('href="https://site.test/tr/f1"');
    expect(html).toContain("<ul");
    expect(html).toContain("<blockquote");
    expect(text).toContain("BAHREYN");
    expect(text).toContain("takvim (https://site.test/tr/f1)");
    expect(text).toContain("- iki");
  });

  it("escapes typed HTML and drops unsafe links", () => {
    const { html } = richToEmail('<script>x</script> [tıkla](javascript:alert(1))', SITE);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain('href="javascript');
  });

  it("adds the reason and the personal opt-out link", () => {
    const { html, text } = campaignEmail("Konu", "Merhaba", {
      siteName: "Late Breaker",
      siteUrl: SITE,
      optOutUrl: "https://site.test/tr/newsletter?token=abc",
      optOutLabel: "Abonelikten çık",
      reason: "Abone olduğunuz için",
    });
    expect(html).toContain('href="https://site.test/tr/newsletter?token=abc"');
    expect(html).toContain("Abone olduğunuz için");
    expect(text).toContain("Abonelikten çık: https://site.test/tr/newsletter?token=abc");
  });
});
