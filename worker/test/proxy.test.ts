import { describe, expect, it } from "vitest";
import { joinUpstreamUrl, sanitizeRelativePath, stripPrefix } from "../src/utils/path";
import { isGithubProxyPath } from "../src/proxies/github";
import {
  parseBearerChallenge,
  parseClientBasicCredential,
  parseOciPath,
  resolveDefaultScope,
} from "../src/proxies/oci";
import { ProxyError } from "../src/utils/errors";
import { basicAuthHeader, shouldForwardResponseHeader } from "../src/utils/headers";

describe("path utils", () => {
  it("joins upstream base paths", () => {
    expect(
      joinUpstreamUrl("https://repo.maven.apache.org/maven2", "org/slf4j/slf4j-api/maven-metadata.xml").href,
    ).toBe("https://repo.maven.apache.org/maven2/org/slf4j/slf4j-api/maven-metadata.xml");
    expect(joinUpstreamUrl("https://pypi.org/simple", "idna", "format=html").href).toBe(
      "https://pypi.org/simple/idna?format=html",
    );
    expect(joinUpstreamUrl("https://registry.npmjs.org", "react").href).toBe(
      "https://registry.npmjs.org/react",
    );
  });

  it("rejects traversal", () => {
    expect(() => sanitizeRelativePath("../etc/passwd")).toThrow(ProxyError);
    expect(() => sanitizeRelativePath("a//b")).toThrow(ProxyError);
    expect(sanitizeRelativePath("react/-/react-1.0.0.tgz")).toBe("react/-/react-1.0.0.tgz");
  });

  it("strips route prefixes", () => {
    expect(stripPrefix("/npm/react", "/npm")).toBe("react");
    expect(stripPrefix("/npm", "/npm")).toBe("");
    expect(stripPrefix("/npm/", "/npm")).toBe("");
    expect(stripPrefix("/pypi/simple", "/npm")).toBeNull();
  });
});

describe("github path detection", () => {
  it("allows only github hosts", () => {
    expect(isGithubProxyPath("/https://github.com/octocat/Hello-World")).toBe(true);
    expect(isGithubProxyPath("/https://raw.githubusercontent.com/a/b/main/f")).toBe(true);
    expect(isGithubProxyPath("/https://example.com/x")).toBe(false);
  });
});

describe("oci path parsing", () => {
  it("maps docker official images to library/", () => {
    const target = parseOciPath("nginx/manifests/latest");
    expect(target.registry).toBe("dockerhub");
    expect(target.repository).toBe("library/nginx");
    expect(target.suffix).toBe("manifests/latest");
  });

  it("parses prefixed registries", () => {
    expect(parseOciPath("ghcr.io/owner/image/manifests/sha256:abc").registry).toBe("ghcr");
    expect(parseOciPath("quay.io/org/image/blobs/sha256:abc").registry).toBe("quay");
    expect(parseOciPath("registry.k8s.io/pause/manifests/3.8").registry).toBe("kubernetes");
  });

  it("parses referrers API used by modern docker pulls", () => {
    const target = parseOciPath(
      "nginx/referrers/sha256:7f506a8a5a97f0fc5dfbea6036e9826352844f4242c42464505a8497e5528e64",
    );
    expect(target.registry).toBe("dockerhub");
    expect(target.repository).toBe("library/nginx");
    expect(target.suffix).toBe(
      "referrers/sha256:7f506a8a5a97f0fc5dfbea6036e9826352844f4242c42464505a8497e5528e64",
    );
  });
});

describe("oci auth helpers", () => {
  it("parses bearer challenges with and without quotes", () => {
    const challenge = parseBearerChallenge(
      'Bearer realm="https://auth.docker.io/token",service="registry.docker.io",scope="repository:library/nginx:pull"',
    );
    expect(challenge).toEqual({
      realm: "https://auth.docker.io/token",
      service: "registry.docker.io",
      scope: "repository:library/nginx:pull",
    });

    const loose = parseBearerChallenge(
      "Bearer realm=https://ghcr.io/token,service=ghcr.io,scope=repository:cli/cli:pull",
    );
    expect(loose?.realm).toBe("https://ghcr.io/token");
    expect(loose?.service).toBe("ghcr.io");
  });

  it("parses client basic credentials", () => {
    const header = basicAuthHeader("alice", "s3cret");
    expect(parseClientBasicCredential(header)).toEqual({ username: "alice", password: "s3cret" });
    expect(parseClientBasicCredential("Bearer abc")).toBeUndefined();
  });

  it("builds default repository pull scope", () => {
    expect(resolveDefaultScope("library/nginx")).toBe("repository:library/nginx:pull");
  });
});

describe("response header filtering", () => {
  it("strips set-cookie", () => {
    expect(shouldForwardResponseHeader("set-cookie")).toBe(false);
    expect(shouldForwardResponseHeader("content-type")).toBe(true);
  });
});