"""Run alongside npm run dev using Python Playwright and Google Chrome."""
from base64 import b64encode
from pathlib import Path
from playwright.sync_api import sync_playwright

origin = "http://127.0.0.1:1707"
Path("test-results").mkdir(exist_ok=True)
errors = []


def screenshot(page, name):
    page.screenshot(path=f"test-results/{name}.png", full_page=True)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), name


def check_pass(page, download, filename):
    assert download.suggested_filename == "1707-pass.png"
    path = Path("test-results") / filename
    download.save_as(path)
    # Decode the actual download and check for the wireframe and guest text.
    assert page.evaluate("""async data => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + data
        await img.decode()
        if (img.width !== 1200 || img.height !== 760) return false
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        function pixels(x, y, w, h, matches) {
            const {data} = ctx.getImageData(x, y, w, h)
            let count = 0
            for (let i = 0; i < data.length; i += 4) {
                if (matches(data[i], data[i+1], data[i+2])) count++
            }
            return count
        }
        return pixels(700, 200, 390, 350, (r,g,b) => r > 170 && r > b*1.5) > 2000 &&
            pixels(52, 550, 536, 90, (r,g,b) => r > 180 && g > 180 && b > 160) > 300
    }""", b64encode(path.read_bytes()).decode())


def fresh(browser, width=390, height=844, motion="reduce"):
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=True, reduced_motion=motion)
    page.set_default_timeout(11000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(origin)
    page.evaluate("document.fonts.ready")
    return page


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    for w, h in [(1440, 900), (390, 844), (320, 568), (640, 400)]:
        p = fresh(browser, w, h)
        screenshot(p, f"boot-{w}")
        assert p.locator("#audio").get_attribute("aria-pressed") == "false"
        p.tap("#skip")
        p.wait_for_selector("#directions")
        screenshot(p, f"invite-{w}")
        assert "7:30 PM IST" in p.inner_text("main")
        assert "123 Example Street" in p.inner_text("main")
        assert "Demo%20Hall" in p.locator("a[target=_blank]").get_attribute("href")
        p.reload()
        p.wait_for_selector(".ticket")
        p.click("#archive")
        assert p.locator("article").count() == 10
        p.keyboard.press("Escape")
        p.click("#replay")
        p.wait_for_selector("#accept")
        p.close()

    # The constellation follows the guest list, including changes while open.
    for w, h in [(1440, 900), (390, 844)]:
        guests = [f"Guest {i}" for i in range(1, 6)]
        p = browser.new_page(viewport={"width": w, "height": h})
        p.on("pageerror", lambda error: errors.append(str(error)))
        p.route("**/api/guests", lambda route: route.fulfill(json={"names": guests}))
        p.clock.install()
        p.goto(origin)
        for count, label in [(5, "Cassiopeia / 5 stars"), (20, "Ursa Major / 20 stars"),
                             (24, "Ursa Major / 24 guests"), (0, "Awaiting first star")]:
            guests = [f"Guest {i}" for i in range(1, count + 1)]
            p.clock.fast_forward(30000)
            p.wait_for_function("label => document.querySelector('#figure').textContent === label", arg=label)
            p.clock.run_for(1000)
            screenshot(p, f"constellation-{w}-{count}-morph")
            p.clock.run_for(3000)
            screenshot(p, f"constellation-{w}-{count}")
        # A failed refresh keeps the last chart.
        p.unroute("**/api/guests")
        p.route("**/api/guests", lambda route: route.abort())
        p.clock.fast_forward(30000)
        assert p.inner_text("#figure").lower() == "awaiting first star"
        p.close()

    p = fresh(browser)
    p.route("**/api/invite", lambda route: route.abort())
    p.tap("#skip")
    p.wait_for_selector("#retry-details")
    assert not p.is_visible("#directions")
    assert not p.is_visible("a[download]")
    p.unroute("**/api/invite")
    p.tap("#retry-details")
    p.wait_for_selector("#directions")
    assert "Demo Hall" in p.inner_text("#where")
    p.goto(origin + "/invite.html")
    assert "123 Example Street" in p.inner_text("main")
    p.close()

    # A shortened Directions link and the resolved pin can have different formats.
    p = fresh(browser)
    shared = "https://maps.app.goo.gl/DemoLink"
    def shared_invite(route):
        details = route.fetch().json()
        route.fulfill(json={**details, "maps": shared, "pin": {"q": "12.25,34.75"}})

    p.route("**/api/invite*", shared_invite)
    p.route("https://www.google.com/maps**", lambda route: route.fulfill(status=200, body="Test map"))
    p.tap("#skip")
    p.wait_for_selector("#directions")
    assert p.get_attribute("#directions", "href") == shared
    p.click('a[href="/whos-coming"]')
    p.wait_for_selector("iframe")
    assert p.get_attribute("#directions", "href") == shared
    assert "q=12.25%2C34.75" in p.get_attribute("iframe", "src")
    assert not p.is_visible("#map-note")
    p.close()

    for index, phrase in enumerate(["classified", "qualified", "digitally signed"]):
        p = fresh(browser, motion="no-preference" if index == 2 else "reduce")
        # Long pauses must not replace replies or files.
        p.clock.install()
        p.keyboard.press("Enter")
        if index == 0:
            screenshot(p, "messenger")
        p.keyboard.press(str(index + 1))
        p.clock.fast_forward(30000)
        assert phrase in p.inner_text("#thread")
        if index == 0:
            p.tap("#skip")
            p.wait_for_selector(".ticket")
            p.close()
            continue
        assert "Grout bhar denge" in p.text_content(".danger")
        screenshot(p, f"incident-{index}")
        p.tap(".danger button")
        for step, percent in enumerate([6, 34, 67, 84, 99]):
            p.clock.fast_forward(30000)
            assert p.inner_text("output") == f"{percent}%"
            if step == 2:
                assert "WHY IS IT ALWAYS 67" in p.inner_text("#reason")
                original = p.inner_text("#logs")
                p.tap("#previous")
                assert p.inner_text("output") == "34%"
                p.tap("#resolve")
                assert p.inner_text("#logs") == original
                screenshot(p, f"purge-{index}")
            if step < 4:
                p.tap("#resolve")
        assert p.is_visible(".mail")
        assert "GTA 6 is out" in p.text_content(".mail")
        p.tap("#remind")
        assert "2028" in p.inner_text("#denied")
        screenshot(p, f"post-{index}")
        p.tap("#resolve")
        p.wait_for_selector("#swipe")
        if index == 1:
            p.keyboard.press("Enter")
            assert p.is_visible(".ticket")
        else:
            area = p.locator("#swipe").bounding_box()
            p.mouse.move(area["x"] + 60, area["y"] + 101)
            p.mouse.down()
            p.mouse.move(area["x"] + 60, area["y"] + 10, steps=6)
            p.mouse.up()
            p.wait_for_selector("#fast")
            p.clock.fast_forward(1400)
            screenshot(p, "flight")
            p.clock.fast_forward(4000)
        p.wait_for_selector(".ticket")
        p.close()

    for selector in [".danger", "#logs", ".mail", "#swipe", "#fast"]:
        p = fresh(browser, 320, 568, "no-preference" if selector == "#fast" else "reduce")
        p.tap("#accept")
        p.tap(".choices button:first-child")
        if selector != ".danger":
            p.tap(".danger button")
        if selector not in (".danger", "#logs"):
            for _ in range(4):
                p.tap("#resolve")
        if selector in ("#swipe", "#fast"):
            p.tap("#resolve")
        if selector == "#fast":
            p.tap("#swipe")
        p.wait_for_selector(selector)
        screenshot(p, "small-" + selector[1:])
        if selector in (".danger", ".mail"):
            assert p.locator("main .primary").evaluate("""command => {
                const box = command.getBoundingClientRect()
                return box.bottom <= innerHeight &&
                  box.bottom <= document.querySelector("footer").getBoundingClientRect().top
            }"""), selector
        if selector == "#fast":
            p.click("#fast")
            p.wait_for_selector(".ticket")
            p.click("#replay")
            p.wait_for_timeout(3250)
            assert p.is_visible("#accept")
        p.tap("#skip")
        p.wait_for_selector(".ticket")
        p.close()

    p = fresh(browser)
    p.tap("#skip")
    p.tap(".responses button:first-child")
    p.fill('input[name=name]', 'Test guest')
    p.fill('textarea', 'Private message')
    p.route("**/api/rsvp", lambda route: route.abort())
    p.tap("#rsvp button")
    p.wait_for_selector("#rsvp [role=alert]:not(:empty)")
    assert not p.locator(".confirmed").count()
    p.unroute("**/api/rsvp")
    p.tap("#rsvp button")
    p.wait_for_selector(".confirmed")
    assert "Clearance" in p.text_content(".confirmed")
    with p.expect_download() as result:
        p.click("#pass")
    check_pass(p, result.value, "pass.png")
    with p.expect_download() as long_pass:
        p.evaluate("""async () => {
            const {downloadPass} = await import('/pass.js')
            await downloadPass('W'.repeat(60), '31 December 2026', '11:30 PM IST')
        }""")
    check_pass(p, long_pass.value, "pass-long.png")
    assert p.request.get(origin + "/api/guests").json() == {"names": ["Test guest"]}
    # Keep demo addresses off third-party services. Verify the actual embed URL.
    p.route("https://www.google.com/maps**", lambda route: route.fulfill(
        status=200, content_type="text/html", body="Test map"))
    p.click('a[href="/whos-coming"]')
    p.wait_for_selector("#guests li")
    assert p.inner_text("#guests li") == "Test guest"
    assert "Private message" not in p.inner_text("body")
    p.wait_for_selector("iframe")
    assert p.evaluate("""() => {
      const pin = new URL(document.querySelector("iframe").src).searchParams
      return pin.get("output") === "embed" && pin.get("q") ===
        new URL(document.querySelector("#directions").href).searchParams.get("query")
    }""")
    screenshot(p, "guest-list")
    p.click('a[href="/#invite"]')
    p.click("#edit")
    p.click(".responses button:last-child")
    p.click("#rsvp button")
    p.wait_for_selector(".confirmed")
    assert "Exemption" in p.text_content(".confirmed")
    p.reload()
    p.wait_for_selector(".confirmed")
    assert "Exemption" in p.text_content(".confirmed")
    assert p.request.get(origin + "/api/guests").json() == {"names": []}
    p.goto(origin + "/whos-coming")
    p.wait_for_selector('#count:text("0 confirmed")')
    p.route("**/api/guests", lambda route: route.abort())
    p.click("#refresh")
    p.wait_for_selector('#message:text("Couldn’t refresh")')
    assert not errors, errors
    browser.close()
