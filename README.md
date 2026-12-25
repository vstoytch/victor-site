# Personal site

## Password screen

The page opens with a password screen. Until the right password is typed, the page is hidden and the game, its models and the accounts are not loaded. A device that got it right is remembered (`nc.lock` in localStorage).

**To change the password**, run this, type the new one, and paste the line it prints over the `window.LOCK=` line near the top of `index.html`. Every device is then asked again.

```
python3 -c "import hashlib,os,getpass as g;s=os.urandom(16);n=250000;print(\"window.LOCK={salt:'%s',n:%d,key:'%s'};\"%(s.hex(),n,hashlib.pbkdf2_hmac('sha256',g.getpass('New password: ').strip().encode(),s,n).hex()))"
```

**What it does not do:** it is a door for ordinary visitors, not real security. GitHub Pages hands every file to anyone who asks, and this repository is public, so the code and pictures can still be read here, or by opening a file's address directly. Never put anything truly private in this site.
