"""Optional real-browser regression: pip install playwright pillow; playwright install chromium.
Run from any directory: python development/tests/browser-barcode-smoke.py.
Uses synthetic label photos and a deterministic fictional API response, never a private diary.
"""
import functools
import http.server
import os
import secrets
from pathlib import Path
import tempfile
import threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
CODE = '3017620422003'
OTHER = '4006381333931'
L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111']
R = [''.join('1' if c == '0' else '0' for c in x) for x in L]
PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL']
BITS = '101' + ''.join((L if a == 'L' else G)[int(n)] for a,n in zip(PARITY[int(CODE[0])], CODE[1:7])) + '01010' + ''.join(R[int(n)] for n in CODE[7:]) + '101'


def label(path, *, y=330, bars=False, printed='3 017620 422003'):
    image = Image.new('RGB', (1000,460), 'white')
    draw = ImageDraw.Draw(image)
    if bars:
        for i,v in enumerate(BITS):
            if v == '1': draw.rectangle((120+i*8,65,120+i*8+7,280), fill='black')
    draw.text((85,y), printed, font=ImageFont.truetype('DejaVuSans.ttf',65), fill='black')
    image.save(path)


def run():
    server = http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with tempfile.TemporaryDirectory() as temp, sync_playwright() as p:
            temp = Path(temp)
            label(temp/'above.png',y=35)
            label(temp/'below.png')
            label(temp/'both.png',bars=True)
            label(temp/'conflict.png',bars=True,printed='4 006381 333931')
            executable=os.environ.get('PLAYWRIGHT_CHROMIUM_EXECUTABLE')
            browser=p.chromium.launch(headless=True, **({'executable_path':executable} if executable else {}), args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote'])
            ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='block')
            requests=[]
            def product(route):
                assert '/product/'+CODE+'.json?' in route.request.url
                assert route.request.method=='GET' and route.request.post_data is None
                requests.append(route.request.url)
                route.fulfill(json={'status':1,'product':{'code':CODE,'product_name':'Fiktives Testprodukt','nutriments':{'energy-kcal_100g':250,'proteins_100g':10}}},headers={'Access-Control-Allow-Origin':'*'})
            ctx.route('https://world.openfoodfacts.org/api/v2/product/**', product)
            page=ctx.new_page()
            page.goto('http://127.0.0.1:'+str(server.server_port)+'/',wait_until='domcontentloaded')
            password=secrets.token_urlsafe(24)
            page.locator('#new-password').fill(password)
            page.locator('#confirm-password').fill(password)
            page.get_by_role('button',name='Tagebuch anlegen').click()
            modal=page.locator('#modal-root')
            def open_barcode(): page.get_by_role('button',name='Barcode Produkt + Menge').click()
            def wait_result(): page.locator('.barcode-result, .barcode-workflow .notice.warning').first.wait_for(state='visible',timeout=65000)
            def close(): page.get_by_role('button',name='Schließen').click()
            open_barcode()
            page.get_by_text('Alternativ: Barcode-Nummer eintippen').click()
            page.locator('#barcode-code').fill(CODE)
            page.get_by_role('button',name='Produkt anhand der Nummer suchen').click(); wait_result()
            assert 'Fiktives Testprodukt' in modal.inner_text()
            page.locator('#barcode-quantity').fill('80')
            assert '200 kcal' in page.locator('#barcode-portion-preview').inner_text().replace('\n',' ')
            close()
            for name in ['above','below','both','conflict']:
                before=len(requests)
                open_barcode(); page.locator('#barcode-gallery').set_input_files(temp/(name+'.png'))
                assert len(requests)==before
                page.get_by_role('button',name='Foto verarbeiten').click(); wait_result()
                text=modal.inner_text()
                if name=='conflict':
                    assert 'stimmen nicht überein' in text and len(requests)==before and not page.locator('.barcode-result').count(), text
                else:
                    assert CODE in text and 'Fiktives Testprodukt' in text and len(requests)==before+1, text
                    assert ('Aufdruck und Strichcode stimmen überein' if name=='both' else 'Aufgedruckte Nummer erkannt') in text, text
                print(name, 'PASS')
                close()
            assert len(requests)==4
            browser.close()
            print('Manual lookup, OCR above/below, matching bars, disagreement and portion: PASS')
    finally:
        server.shutdown()

if __name__=='__main__': run()
