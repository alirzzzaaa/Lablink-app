@echo off
echo LabLink: allowing TCP 8000 and enabling inbound for Mobile Hotspot...
netsh advfirewall firewall delete rule name="LabLink Hotspot 8000" >nul 2>&1
netsh advfirewall firewall add rule name="LabLink Hotspot 8000" dir=in action=allow protocol=TCP localport=8000 remoteip=192.168.137.0/24 profile=any enable=yes
netsh advfirewall firewall delete rule name="LabLink Any 8000" >nul 2>&1
netsh advfirewall firewall add rule name="LabLink Any 8000" dir=in action=allow protocol=TCP localport=8000 profile=any enable=yes
netsh advfirewall set allprofiles firewallpolicy allowinbound,allowoutbound
netsh advfirewall set allprofiles state on
echo Done. Firewall ON with port 8000 allowed.
pause
