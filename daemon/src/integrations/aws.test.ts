import { describe, it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '../testing.js';
import { awsProfiles, awsConfigPaths } from './providers.js';

/**
 * The profile rules were read out of botocore's own loader
 * (botocore/configloader.py, `build_profile_map` and `_parse_section`), not
 * guessed, and the file locations out of the AWS CLI user guide. These tests
 * run the real parser over real files.
 *
 * What this cannot prove: that the installed AWS CLI agrees with the botocore
 * version these rules were read from.
 */

function files(config: string, credentials = ''): NodeJS.ProcessEnv {
  const dir = tempDir('harness-aws-');
  const c = join(dir, 'config');
  const cr = join(dir, 'credentials');
  writeFileSync(c, config);
  writeFileSync(cr, credentials);
  return { AWS_CONFIG_FILE: c, AWS_SHARED_CREDENTIALS_FILE: cr };
}

describe('the AWS profile list', () => {
  it('honours AWS_CONFIG_FILE and AWS_SHARED_CREDENTIALS_FILE', () => {
    const env = files('[profile only-here]\nregion = eu-west-1\n');
    expect(awsProfiles(env)).toEqual(['only-here']);
    // And the defaults are the documented paths.
    const d = awsConfigPaths({});
    expect(d.config).toMatch(/\.aws\/config$/);
    expect(d.credentials).toMatch(/\.aws\/credentials$/);
  });

  it('treats [default] as a profile and [profile X] as X', () => {
    const env = files('[default]\nregion = us-east-1\n\n[profile prod]\nregion = us-east-2\n');
    expect(awsProfiles(env).sort()).toEqual(['default', 'prod']);
  });

  it('does not offer an sso-session or a services section as a profile', () => {
    // This is the bug the botocore read found: the old regex turned
    // `[sso-session my-sso]` into a profile called "sso-session my-sso".
    const env = files([
      '[profile real]', 'sso_session = my-sso', '',
      '[sso-session my-sso]', 'sso_start_url = https://example.awsapps.com/start', '',
      '[services my-services]', 's3 =', '  endpoint_url = https://example.com', '',
      '[plugins]', 'cli_legacy_plugin_path = /x', '',
    ].join('\n'));
    expect(awsProfiles(env)).toEqual(['real']);
  });

  it('unquotes a section name and drops one that is not exactly two parts', () => {
    const env = files('[profile "my name"]\nx=1\n\n[profile]\ny=2\n\n[profile a b]\nz=3\n');
    expect(awsProfiles(env)).toEqual(['my name']);
  });

  it('takes every section of the credentials file verbatim', () => {
    // No `profile ` prefix is stripped there: botocore parses that file raw.
    const env = files('', '[default]\naws_access_key_id = x\n\n[deploy]\naws_access_key_id = y\n');
    expect(awsProfiles(env).sort()).toEqual(['default', 'deploy']);
  });

  it('ignores comments and indented subsection lines', () => {
    const env = files([
      '# [profile commented-out]', '; [profile also-commented]',
      '[profile real]', 's3 =', '  [not-a-section]', '  addressing_style = path',
    ].join('\n'));
    expect(awsProfiles(env)).toEqual(['real']);
  });

  it('returns nothing when neither file exists', () => {
    expect(awsProfiles({
      AWS_CONFIG_FILE: '/nope/config', AWS_SHARED_CREDENTIALS_FILE: '/nope/credentials',
    })).toEqual([]);
  });
});
