"""Deploy the article notes endpoint to the existing panzhiming.com ESA site."""
import os
import sys
from pathlib import Path
from urllib.parse import urlsplit

import requests
from alibabacloud_esa20240910 import models
from alibabacloud_esa20240910.client import Client
from alibabacloud_tea_openapi.utils_models import Config

SITE = "panzhiming.com"
NAME = "pzm-article-comments"
RULE = '((http.host eq "panzhiming.com") or (http.host eq "www.panzhiming.com")) and (http.request.uri.path eq "/api/comments")'
client = Client(Config(access_key_id=os.environ["ALIYUN_ACCESS_KEY_ID"],
                       access_key_secret=os.environ["ALIYUN_ACCESS_KEY_SECRET"],
                       region_id="cn-hangzhou", endpoint="esa.cn-hangzhou.aliyuncs.com"))


def call(action, request):
    print(action, flush=True)
    try:
        return getattr(client, action)(request).body
    except Exception as error:
        # Upload tickets, function variables and request bodies must stay out of CI logs.
        code = getattr(error, "code", None) or type(error).__name__
        raise SystemExit(f"ESA {action} failed: {code}") from None


def deploy():
    sites = call("list_sites", models.ListSitesRequest(site_name=SITE)).sites or []
    site = next((s for s in sites if s.site_name == SITE), None)
    if site is None:
        sys.exit("The deployment identity cannot see the existing panzhiming.com site.")
    routines = call("list_user_routines", models.ListUserRoutinesRequest(search_key_word=NAME)).routines or []
    if not any(r.routine_name == NAME for r in routines):
        call("create_routine", models.CreateRoutineRequest(name=NAME, description="Article notes for panzhiming.com"))
    variables = {
        key: models.EnvironmentVariablesValue(type="secret_text" if key == "NOTION_API_KEY" else "plain_text",
                                               value=os.environ[key])
        for key in ("NOTION_API_KEY", "NOTION_BLOG_DB_ID", "NOTION_COMMENTS_DB_ID")
    }
    call("set_routine_environment_variables", models.SetRoutineEnvironmentVariablesRequest(
        name=NAME, env="production", environment_variables=variables))
    ticket = call("get_routine_staging_code_upload_info", models.GetRoutineStagingCodeUploadInfoRequest(name=NAME))
    fields = dict(ticket.oss_post_config)
    url = urlsplit(fields.pop("Url"))
    if not (url.hostname or "").endswith(".aliyuncs.com"):
        sys.exit("Unexpected OSS upload hostname.")
    if "XOssSecurityToken" in fields:
        fields["x-oss-security-token"] = fields.pop("XOssSecurityToken")
    code = Path("esa/article-comments.mjs").read_bytes()
    result = requests.post(url._replace(scheme="https").geturl(), data=fields,
                           files={"file": ("index.js", code, "text/javascript")}, timeout=30, allow_redirects=False)
    if not 200 <= result.status_code < 300:
        sys.exit(f"ESA code upload failed: HTTP {result.status_code}")
    revision = call("commit_routine_staging_code", models.CommitRoutineStagingCodeRequest(name=NAME, deploy_env="production"))
    call("publish_routine_code_version", models.PublishRoutineCodeVersionRequest(
        name=NAME, env="production", code_version=revision.code_version))
    routes = call("list_routine_routes", models.ListRoutineRoutesRequest(routine_name=NAME)).configs or []
    route = next((r for r in routes if r.site_id == site.site_id and r.route_name == NAME), None)
    if route:
        if route.rule != RULE or route.route_enable != "on":
            sys.exit("The existing article comment route has different settings. Inspect before changing it.")
    else:
        call("create_routine_route", models.CreateRoutineRouteRequest(site_id=site.site_id, route_name=NAME,
             routine_name=NAME, route_enable="on", rule=RULE, bypass="off", fallback="off", timeout="20"))
    print("Article comment route deployed.")


if __name__ == "__main__":
    deploy()
