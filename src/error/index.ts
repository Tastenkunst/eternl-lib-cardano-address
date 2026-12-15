export const ErrorKeys        = {

  INVALID_ADDRESS:            'ErrorKeys.invalidAddress',
  INVALID_DREP_ID:            'ErrorKeys.invalidDRepId',
  INVALID_VOTER_TYPE:         'ErrorKeys.invalidVoterType',
  INVALID_GOV_ACTION_ID:      'ErrorKeys.invalidGovActionId',
  INVALID_HEX:                'ErrorKeys.invalidHex',
  INVALID_BECH32:             'ErrorKeys.invalidBech32'
} as const

export type ErrorKey          = typeof ErrorKeys[keyof typeof ErrorKeys]
