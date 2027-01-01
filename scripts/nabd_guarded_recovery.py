import json, os, re, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone, timedelta

SITE="https://nabdacademy-arch.github.io/nabd-academy-2023"
GH="https://api.github.com/repos/nabdacademy-arch/nabd-academy-2023"
BH="https://bot-hosting.net/api/v1"
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None
opener=urllib.request.build_opener(NoRedirect)
def api(base,path,token,method="GET",body=None):
    headers={"Authorization":"Bearer "+token,"Accept":"application/json","User-Agent":"NABD-Recovery/1.0","Content-Type":"application/json"}
    request=urllib.request.Request(base+path,headers=headers,method=method,data=json.dumps(body).encode() if body is not None else None)
    with opener.open(request,timeout=55) as response:
        return json.load(response)
def probe(path):
    try:
        request=urllib.request.Request(SITE+path,headers={"User-Agent":"NABD-Recovery/1.0"})
        with opener.open(request,timeout=12) as response:
            return "up" if response.status==200 and response.read(4096) else "unknown"
    except urllib.error.HTTPError as exc:
        return "down" if exc.code in (404,500,502,503,504) else "unknown"
    except (OSError,ValueError):
        return "unknown"
def pages_policy(samples,builds,sha,now):
    if samples!=["down"]*4 or not isinstance(builds,list) or not builds:
        return False
    latest=builds[0]
    if latest.get("status")!="errored" or latest.get("commit")!=sha:
        return False
    try:
        age=now-datetime.fromisoformat(latest["created_at"].replace("Z","+00:00"))
    except (KeyError,ValueError,TypeError):
        return False
    if not timedelta(minutes=45)<=age<=timedelta(hours=24):
        return False
    same=[b for b in builds if b.get("commit")==sha]
    # Retry only a previously successful revision; at most two failed builds.
    return any(b.get("status")=="built" for b in same) and sum(b.get("status")=="errored" for b in same)<2
def valid_monitor_id(value):
    # Match the safe opaque identifier format used by the provisioning workflow.
    return isinstance(value, str) and re.fullmatch(r"[A-Za-z0-9_-]+", value) is not None

def monitor_identity_issues(item):
    # Emit fixed field names only, never credentials, IDs or provider response values.
    if not isinstance(item, dict):
        return ["response_shape"]
    return [field for field, expected in (("owned", True),
            ("name", "NABD-CORTEX-MONITOR"), ("status", "active"),
            ("runtime", "python"))
            if (item.get(field) is not True if field == "owned" else item.get(field) != expected)]

def resolve_monitor_runtime(item, listed, startup):
    """Use the documented startup endpoint only for an omitted detail runtime.
    Never override conflicting values, and corroborate with the listing."""
    if not isinstance(item, dict) or not isinstance(listed, dict):
        return item
    if item.get("runtime") is not None:
        return item
    if (listed.get("runtime") == "python"
            and isinstance(startup, dict)
            and startup.get("runtime") == "python"
            and startup.get("entryFile") == "nabd_monitor.py"):
        return dict(item, runtime="python")
    return item

def read_monitor_identity(path, token, listed):
    current = api(BH, path, token)
    if isinstance(current, dict) and current.get("runtime") is None:
        startup = api(BH, path + "/startup", token)
        return resolve_monitor_runtime(current, listed, startup)
    return current

def is_active_owned_monitor(item):
    return not monitor_identity_issues(item)

def monitor_diagnostic_ready(diagnostic):
    # Treat provider JSON as untrusted: malformed nested shapes must fail closed.
    if not isinstance(diagnostic, dict):
        return False
    startup = diagnostic.get("startup")
    logs = diagnostic.get("logs")
    return (
        diagnostic.get("state") == "offline"
        and diagnostic.get("installing") is False
        and isinstance(startup, dict)
        and startup.get("entryFile") == "nabd_monitor.py"
        and isinstance(logs, list)
        and any("NABD_CORTEX_MONITOR_V1_READY" in line
                for line in logs if isinstance(line, str))
    )

def monitor_policy(item,first,second):
    return (is_active_owned_monitor(item)
        and monitor_diagnostic_ready(first)
        and monitor_diagnostic_ready(second))
def tests():
    now=datetime.now(timezone.utc); sha="a"*40
    failure={"status":"errored","commit":sha,"created_at":(now-timedelta(hours=1)).isoformat()}
    good={"status":"built","commit":sha}
    assert pages_policy(["down"]*4,[failure,good],sha,now)
    assert not pages_policy(["down"]*3+["unknown"],[failure,good],sha,now)
    assert not pages_policy(["down"]*4,[failure],sha,now)
    assert not pages_policy(["down"]*4,[failure,failure,good],sha,now)
    assert not pages_policy(["down"]*4,[failure,good],"b"*40,now)
    assert not pages_policy(["down"]*4,[dict(failure,status="building"),good],sha,now)
    item={"owned":True,"name":"NABD-CORTEX-MONITOR","status":"active","runtime":"python"}
    d={"state":"offline","installing":False,"startup":{"entryFile":"nabd_monitor.py"},"logs":["NABD_CORTEX_MONITOR_V1_READY"]}
    assert monitor_policy(item,d,d)
    omitted = {k:v for k,v in item.items() if k != "runtime"}
    startup = {"runtime":"python","entryFile":"nabd_monitor.py"}
    assert resolve_monitor_runtime(omitted,item,startup) == item
    assert not is_active_owned_monitor(resolve_monitor_runtime(omitted,item,dict(startup,runtime="nodejs")))
    assert not is_active_owned_monitor(resolve_monitor_runtime(omitted,dict(item,runtime="nodejs"),startup))
    assert not is_active_owned_monitor(resolve_monitor_runtime(dict(item,runtime="nodejs"),item,startup))
    assert not is_active_owned_monitor(resolve_monitor_runtime(omitted,item,dict(startup,entryFile="other.py")))
    assert not is_active_owned_monitor(resolve_monitor_runtime(omitted,item,None))
    assert not is_active_owned_monitor(resolve_monitor_runtime(dict(omitted,owned=False),item,startup))
    for ident in ("dep_abc-123", "abc-123", "12345", "f81d4fae-7dec-11d0-a765-00a0c91e6bf6"):
        assert valid_monitor_id(ident)
    for ident in ("", ".", "..", "../abc", "a/b", "a%2Fb", "a?b", "a#b", "a\n", 123, None):
        assert not valid_monitor_id(ident)
    assert monitor_identity_issues(None)==["response_shape"]
    assert monitor_identity_issues(item)==[]
    assert monitor_identity_issues(dict(item, owned=1))==["owned"]
    assert monitor_identity_issues(dict(item, status="expired", runtime="node"))==["status","runtime"]
    assert not is_active_owned_monitor(None)
    assert not is_active_owned_monitor(dict(item, name="other"))
    assert not is_active_owned_monitor(dict(item, runtime="node"))
    for state in ("running","unknown","starting","installing","stopping"):
        assert not monitor_policy(item,d,dict(d,state=state))
    assert not monitor_policy(dict(item,owned=False),d,d)
    assert not monitor_policy(dict(item,status="expired"),d,d)
    assert not monitor_policy(item,d,dict(d,logs=[]))
    assert not monitor_policy(item,d,dict(d,installing=True))
    # Malformed or incomplete provider diagnostics must never authorize recovery.
    for malformed in (None, [], "offline", 1, {"state":"offline"}, 
                      {"state":"offline","installing":False,"startup":"nabd_monitor.py","logs":["NABD_CORTEX_MONITOR_V1_READY"]},
                      {"state":"offline","installing":False,"startup":{"entryFile":"nabd_monitor.py"},"logs":"NABD_CORTEX_MONITOR_V1_READY"},
                      {"state":"offline","installing":False,"startup":{"entryFile":"nabd_monitor.py"},"logs":[None, 7, {}]}):
        assert not monitor_diagnostic_ready(malformed)
        assert not monitor_policy(item,malformed,d)
        assert not monitor_policy(item,d,malformed)
    assert runtime_evidence(None) == "invalid-shape"
    assert runtime_evidence({}) == "missing"
    assert runtime_evidence({"runtime":"python"}) == "python"
    assert runtime_evidence({"runtime":"Python"}) == "python-alias"
    assert runtime_evidence({"runtime":"unexpected-private-value"}) == "other"
    print("Recovery policy tests passed")
def pages():
    samples=[probe("/"),probe("/nabd-cortex.html")]
    if samples==["up","up"]:
        print("Primary site healthy; no change"); return
    time.sleep(10)
    samples += [probe("/"),probe("/nabd-cortex.html")]
    if samples!=["down"]*4:
        raise SystemExit("Primary not confirmed healthy or fully down; no mutation")
    token=os.environ["GH_TOKEN"]
    config=api(GH,"/pages",token)
    if config.get("build_type")!="legacy" or config.get("source",{}).get("branch")!="main":
        raise SystemExit("Unexpected Pages configuration; no mutation")
    head=api(GH,"/git/ref/heads/main",token)["object"]["sha"]
    builds=api(GH,"/pages/builds?per_page=30",token)
    if not pages_policy(samples,builds,head,datetime.now(timezone.utc)):
        raise SystemExit("No safe rebuild candidate; manual diagnosis required")
    # Re-read head to reduce races; never change branches or files.
    if api(GH,"/git/ref/heads/main",token)["object"]["sha"]!=head:
        raise SystemExit("Revision changed; no mutation")
    api(GH,"/pages/builds",token,"POST",{})
    print("Rebuild requested; checking actual public response")
    for _ in range(3):
        time.sleep(20)
        if [probe("/"),probe("/nabd-cortex.html")]==["up","up"]:
            print("Public routes recovered"); return
    raise SystemExit("Rebuild requested but recovery not yet verified")
def runtime_evidence(payload):
    """Report only bounded categories; never dump provider values or identifiers."""
    if not isinstance(payload, dict):
        return "invalid-shape"
    if payload.get("runtime") is None:
        return "missing"
    if payload.get("runtime") == "python":
        return "python"
    if payload.get("runtime") in ("python3", "Python", "PYTHON"):
        return "python-alias"
    return "other"

def monitor_inspect():
    """Read-only diagnostic: never create, start, restart or modify a deployment."""
    token = os.environ.get("BH_API_KEY")
    if not token:
        raise SystemExit("Host secret missing; no mutation")
    result = api(BH, "/deployments", token)
    rows = result.get("deployments") if isinstance(result, dict) else None
    if not isinstance(rows, list):
        raise SystemExit("Unexpected host response; no mutation")
    matches = [r for r in rows if isinstance(r, dict) and r.get("name") == "NABD-CORTEX-MONITOR" and r.get("owned") is True]
    if len(matches) != 1 or not valid_monitor_id(matches[0].get("id")):
        raise SystemExit("Owned monitor not uniquely identified; no mutation")
    listed = matches[0]
    path = "/deployments/" + listed["id"]
    detail = api(BH, path, token)
    startup = api(BH, path + "/startup", token)
    print("Runtime evidence: list=" + runtime_evidence(listed) + " detail=" + runtime_evidence(detail) + " startup=" + runtime_evidence(startup), flush=True)
    print("Startup evidence: entry_matches=" + str(isinstance(startup, dict) and startup.get("entryFile") == "nabd_monitor.py") +
          " command_matches=" + str(isinstance(startup, dict) and startup.get("startCommand") == "python3 -u nabd_monitor.py"), flush=True)
    current = resolve_monitor_runtime(detail, listed, startup)
    issues = monitor_identity_issues(current)
    diagnostic = api(BH, path + "/diagnose", token)
    state = diagnostic.get("state") if isinstance(diagnostic, dict) else None
    permitted_states = ("running", "offline", "starting", "stopping", "installing")
    print("Read-only diagnosis: state=" + (state if state in permitted_states else "unknown") +
          " restart_evidence=" + str(monitor_diagnostic_ready(diagnostic)), flush=True)
    if issues:
        raise SystemExit("Monitor identity unverified: " + ", ".join(issues) + "; no mutation")
    print("Monitor identity verified; read-only inspection complete; no mutation")

def monitor():
    token=os.environ.get("BH_API_KEY")
    if not token: raise SystemExit("Host secret missing; independent checks unaffected")
    rows=api(BH,"/deployments",token).get("deployments")
    if not isinstance(rows,list): raise SystemExit("Unexpected host response")
    matches=[r for r in rows if isinstance(r,dict) and r.get("name")=="NABD-CORTEX-MONITOR" and r.get("owned") is True]
    if len(matches)!=1: raise SystemExit("No unique owned monitor; no mutation")
    item=matches[0]; ident=item.get("id","")
    if not valid_monitor_id(ident): raise SystemExit("Invalid monitor id")
    path="/deployments/"+ident
    current=read_monitor_identity(path,token,item)
    issues=monitor_identity_issues(current)
    if issues: raise SystemExit("Monitor verification failed for: "+", ".join(issues)+"; no mutation")
    first=api(BH,path+"/diagnose",token)
    if first.get("state")=="running":
        print("Monitor running; no change"); return
    time.sleep(15)
    second=api(BH,path+"/diagnose",token)
    current=read_monitor_identity(path,token,item)
    if not monitor_policy(current,first,second): raise SystemExit("No safe restart candidate; independent checks continue")
    result=api(BH,path+"/power",token,"POST",{"action":"start","waitSeconds":20})
    check=api(BH,path+"/diagnose",token)
    if result.get("state")!="running" or check.get("state")!="running":
        raise SystemExit("Start attempted once; running state not verified")
    print("Monitor running state verified after recovery; application health not independently verified")
if __name__=="__main__":
    tests()
    try:
        if sys.argv[1]=="pages": pages()
        elif sys.argv[1]=="monitor": monitor()
        elif sys.argv[1]=="inspect": monitor_inspect()
        elif sys.argv[1]!="test": raise SystemExit("Invalid command")
    except urllib.error.HTTPError as e:
        raise SystemExit("Recovery API HTTP "+str(e.code)) from None
    except (OSError,ValueError,KeyError,TypeError,AttributeError):
        raise SystemExit("Recovery evidence unavailable or invalid; stopped safely") from None
