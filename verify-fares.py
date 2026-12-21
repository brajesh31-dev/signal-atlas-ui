from os import environ
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


with sync_playwright() as playwright:
    for width, method in [(320, "keys"), (390, "touch"), (820, "mouse"), (1280, "mouse")]:
        browser = playwright.chromium.launch(
            executable_path=environ.get("CHROMIUM"),
            args=["--no-sandbox", "--no-zygote", "--single-process", "--disable-dev-shm-usage"],
        )
        page = browser.new_page(
            viewport={"width": width, "height": 900}, has_touch=method == "touch",
            is_mobile=method == "touch", reduced_motion="reduce" if method == "keys" else "no-preference",
        )
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(Path("Signal-Atlas-Metro-Interactive.html").resolve().as_uri())
        host = page.locator("atlas-fare-cap-meter")
        progress = host.get_by_role("progressbar")
        add = host.get_by_role("button", name="Add demo ride")
        undo = host.get_by_role("button", name="Undo last ride")

        def activate(button):
            if method == "keys":
                button.focus()
                button.press("Enter")
            elif method == "touch":
                button.tap()
            else:
                button.click()

        expect(progress).to_have_attribute("aria-valuenow", "480")
        expect(host.get_by_text("$2.70 to the daily cap")).to_be_visible()
        activate(add)
        expect(progress).to_have_attribute("aria-valuenow", "720")
        expect(host.get_by_text("$0.30 to the daily cap")).to_be_visible()
        activate(add)
        expect(progress).to_have_attribute("aria-valuenow", "750")
        expect(host.get_by_text("Daily cap reached")).to_be_visible()
        expect(host.get_by_text("$2.10 saved", exact=False)).to_be_visible()
        activate(add)
        expect(progress).to_have_attribute("aria-valuenow", "750")
        expect(host.get_by_text("$4.50 saved", exact=False)).to_be_visible()
        activate(undo)
        activate(undo)
        expect(progress).to_have_attribute("aria-valuenow", "720")
        if method == "keys":
            assert host.locator(".credit").evaluate("e=>getComputedStyle(e).transitionDuration==='0s'")
        assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
        host.evaluate("""e=>{e.removeAttribute('demo');e.ledger={currency:'GBP',capCents:500,charges:[250,250,250,-3,1.5,'900']}}""")
        expect(add).to_be_hidden()
        expect(progress).to_have_attribute("aria-valuetext", "£5.00 of £5.00")
        assert host.evaluate("e=>e.summary") == {
            "capCents": 500, "nominalCents": 750, "paidCents": 500,
            "remainingCents": 0, "savedCents": 250, "rides": 3,
        }
        host.evaluate("e=>{e.ledger={currency:'JPY',capCents:500,charges:[250]}}")
        expect(host.get_by_text("No fare history supplied.")).to_be_visible()
        expect(progress).to_be_hidden()
        assert not errors, errors
        print(f"{width} {method}: real cap arithmetic, reversal, supplied data and reduced motion", flush=True)
        browser.close()
